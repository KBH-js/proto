# CLAUDE.md

pnpm workspace 모노레포. Host(웹 데스크탑 셸, 루트 `src/`)가 Module Federation 2.x **런타임 API**로 Remote 앱들(`packages/remote-network`, `packages/remote-compute`)을 동적 등록·로딩한다. 빌드는 전부 Rsbuild(Rspack). 테스트는 Vitest+MSW(`pnpm test`) + Playwright E2E(`pnpm test:e2e`).

이 파일이 에이전트·사람 공통 규약의 **단일 소스**다(`AGENTS.md`는 이 파일을 가리키는 포인터).

작업별 상세 문서는 필요할 때만 읽는다:
- Remote 아키텍처·배포·트러블슈팅 → [packages/REMOTES.md](./packages/REMOTES.md)
- 테스트 레이어·스위트 목록·E2E/스모크 → [e2e/TESTING.md](./e2e/TESTING.md)

## Commands

Host (루트):

```bash
pnpm dev          # http://localhost:5173
pnpm dev:remotes  # 모든 remote를 dev 모드로 병렬 실행 (:5003–:5004)
pnpm build        # tsc -b && rsbuild build
pnpm lint         # eslint . (호스트에만 lint 스크립트 있음)
pnpm typecheck    # tsc -b + 전 패키지 typecheck
pnpm test         # Vitest — host + remote 패키지 + eslint-rules 전 스위트
pnpm test:e2e     # Playwright (dev 서버 3개 자동 기동)
pnpm preview
```

Remote (각 `packages/remote-*`): `pnpm dev` — Rsbuild MF 플러그인은 dev 모드에서 컨테이너를 바로 서빙한다 (build+preview 불필요).

## Module Federation 구조 (중요)

- Host는 빌드 타임에 **remote를 선언하지 않는다**. 부팅 시 `public/remotes.manifest.json`을 fetch → `registerRemotes()` 런타임 등록 (`src/federation/runtime.ts`, `src/federation/catalog.ts`).
- Remote 추가/이동은 manifest 수정으로 끝난다 — Host 재빌드 불필요. dev에선 `devEntryUrl`, prod에선 `entryUrl`(각 remote의 `mf-manifest.json`) 사용.
- 모든 엔트리는 async boundary 필수: `main.tsx`는 `import('./bootstrap')` 한 줄. 어기면 "loadShareSync failed" 에러.
- **exposed 모듈이 자기 CSS를 직접 import**해야 호스트에서 스타일이 주입된다. `body`/`html` 전역 규칙은 `standalone.css`(standalone 엔트리 전용)에만 — exposed 그래프에 넣으면 호스트 document를 오염시킨다.
- **Remote Tailwind 유틸리티는 remote 루트로 스코프**한다: 각 remote `tailwind.config.js`에 `important: '.remote-<id>'`(selector strategy). remote CSS는 호스트 `<head>`에 주입되므로, 스코프가 없으면 remote의 `.hidden`·`.grid-cols-1` 등이 호스트의 반응형 variant(`hidden md:flex`, `@md:grid-cols-3`)를 덮어쓴다. 유틸리티는 스코프 요소의 **자손**에만 적용되므로 `.remote-<id>`는 `display: contents` 래퍼로 두고 스타일은 그 안쪽 루트 div에 건다 (standalone `App.tsx`도 같은 래퍼 필요).
- Remote 로드 실패는 해당 창의 ErrorBoundary에 격리된다. **Try Again** = `registerRemotes([...], { force: true })`로 컨테이너 캐시 초기화 + 새 `React.lazy` 래퍼 교체. 래퍼는 반드시 `useState`로 보관 — `useMemo`는 React Compiler가 재계산을 건너뛰어 캐시된 rejection이 재사용된다 (WindowFrame.tsx).
- React/ReactDOM은 singleton 공유, `requiredVersion: '^19.0.0'` 양쪽 일치 필수.
- Remote dev 서버는 절대 URL `dev.assetPrefix` 필수 (cross-origin 청크 로드). prod는 `ASSET_PREFIX` env.
- React Compiler는 호스트에만, `@rsbuild/plugin-babel`(pluginReact보다 앞) 경유.

## Architecture

- `src/federation/` — MF 런타임 헬퍼(`runtime.ts`: registerAppRemotes/forceRefreshRemote/loadRemoteComponent)와 카탈로그 fetch/검증(`catalog.ts`).
- `src/registry/appRegistry.ts` — zustand 스토어. 로컬 앱은 정적 시드, remote 앱은 `initializeAppRegistry()`가 manifest에서 머지. `status: loading|ready|degraded` — manifest 실패 시 로컬 앱만 노출(크래시 금지).
- `src/store/windowStore.ts` — Zustand 전역 스토어(`persist`로 localStorage에 창 배치 저장). 창 열기(싱글 인스턴스 + cascade)/닫기/포커스(zIndex 정규화)/최소화/최대화/Aero 스냅/이동/리사이즈. 지오메트리 계산은 `src/utils/windowGeometry.ts` 공유(스냅 rect, 엣지 감지, viewport clamp — rehydrate/resize 재사용).
- `src/components/` — atomic design (atoms/molecules/organisms/templates/shared). `organisms/WindowFrame.tsx`가 react-rnd 기반 창 본체 + remote lazy 로딩/재시도 소유.
- `src/config/portfolio.config.ts` — 소유자 정보, 소셜 링크, 이력서 URL(`public/resume.pdf`) 등 포트폴리오 설정. 이력서 PDF는 `.github/workflows/sync-resume.yml`(시크릿 `RESUME_GDOC_ID`)로 Google Docs에서 수동/주간 동기화 가능.
- `packages/shared` — 빌드 스텝 없는 패키지. 디자인 토큰(`theme.js` + `theme.d.ts` → `@proto/shared/theme`)과 Liquid Glass 표면(`LiquidGlass.tsx` + `glass.css` → `@proto/shared/glass`)을 export. glass는 현재 호스트 전용 소비이며 호스트 rsbuild.config.ts가 MF 싱글턴으로 공유 선언. remote들은 독립 배포를 위해 토큰 로컬 복사본(`src/theme.js`) 사용. 호스트는 theme 단일 소스를 직접 소비(Desktop wallpaper, Tailwind config).
- `packages/remote-network` — 클라우드 네트워크 대시보드 remote(포트 5003). MSW-mockable `fetch` REST(`/api/network/*`, 호스트 임베드 시 cross-origin SW 불가 → 인메모리 폴백; 표준은 Vitest node로 검증) + **TanStack Query**(캐싱/로딩/에러/장애 주입). i18n은 remote-local 사전 + `useHostLocale`(아래 브리지), 테마는 `.remote-network` 스코프 CSS-변수 토큰으로 호스트 `.dark`에 반응.
- `packages/remote-compute` — 클라우드 컴퓨트 대시보드 remote(포트 5004). remote-network와 동일 아키텍처(`/api/compute/*` MSW REST + 인메모리 폴백, TanStack Query, `.remote-compute` 스코프 토큰 — accent만 violet). 시드 데이터의 fixed IP는 remote-network의 플로팅 IP 매핑과 교차 일치.
- `src/federation/hostBridge.ts` — prefs·가시성→remote 브리지. locale/theme 변화와 창별 가시성(`computeWindowVisibility`: 최소화·상위 창 가림 ≥85%·백그라운드 탭 판별)을 `window.__PROTO_LOCALE__`/`__PROTO_THEME__`/`__PROTO_APP_VISIBILITY__` 시드, `document.documentElement.lang` 동기화, `host:locale-changed`/`host:theme-changed`/`host:visibility-changed` CustomEvent로 발행(`bootstrap.tsx`에서 1회 init). 독립 빌드 remote가 호스트 스토어를 import하지 않고 소비하는 경로.

## 게이트 (전부 통과해야 머지 가능)

PR을 올리기 전 로컬에서:

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm -r build   # CI verify job과 동일
pnpm test:e2e                          # Playwright E2E (dev 서버 3개 자동 기동)
```

같은 검사가 GitHub Actions(`.github/workflows/ci.yml`)에서 PR마다 강제된다: lint · typecheck · Vitest · 호스트 빌드 · 전체 remote 빌드 · E2E.
추가로 Vercel 배포가 성공할 때마다 `.github/workflows/deploy-smoke.yml`이 배포된 URL에 스모크(`pnpm test:smoke` — manifest 해석·remote CORS·부팅)를 돌린다. Preview 배포의 결과는 PR 커밋에 체크로 붙는다.

## 하드 가드레일 (lint/타입이 기계적으로 차단)

- **raw 컬러·px 금지**: `eslint-rules/no-raw-colors.js`(`local/no-raw-colors`)가 `.ts/.tsx`의 raw hex/rgb/hsl을 error로 차단. 색은 토큰 소스(`theme.js`, CSS 변수)·Tailwind 토큰 클래스에서만. 예외: `src/store/toastStore.ts`(콘솔 `%c` 아트, config 오버라이드). `eslint-rules/no-raw-px.js`(`local/no-raw-px`)는 Tailwind arbitrary px(`text-[10px]`, `w-[52px]`)를 차단 — 사이즈는 공유 스케일 토큰(`text-2xs`/`text-3xs` 포함, `theme.js` fontSize가 호스트 tailwind.config에 연결됨) 또는 rem arbitrary 값으로만. 런타임 픽셀 연산(창 지오메트리)은 대상 아님.
- **i18n 키는 ko/en 양쪽 필수** — `src/i18n/locales/ko.ts`가 소스, `en.ts`는 ko의 타입 미러(`Resources = typeof ko`). 한쪽에만 키를 추가하면 `tsc -b`(= `pnpm build`)가 실패한다. `t()`는 `TKey`(ko의 leaf 경로 union)만 받으므로 없는 키도 컴파일 에러.
- **UI 문구는 사전 경유 필수** — `local/no-untranslated-ui`가 JSX의 literal `aria-label`/`title`/`placeholder`/`alt`, 한글 JSX 텍스트, locale 인자 없는 `toLocale*String()`을 error로 차단. 값 자체(en에 한글 혼입, 번역 누락, placeholder 불일치)는 `src/i18n/locales.test.ts`가 host + remote 사전 전부 검사.
- **언어 토글은 전환 대상 언어를 표기** — 한국어 UI에선 `EN` 배지 + "Switch to English", 영어 UI에선 `KO` + "한국어로 전환". 반드시 `localeSwitch(locale)`(`src/i18n`)를 쓴다.

## 워크플로 규약

- **새 remote 앱은 반드시 `add-remote-app` skill**로 스캐폴딩 — 수동 미러링 금지 (아래 "새 Remote 추가 절차").
- 커밋은 conventional commits(`feat(scope):`, `fix(scope):` …), 본문은 한국어 허용.
- 문서(CLAUDE.md, `packages/REMOTES.md`, `e2e/TESTING.md`, skills)가 실제 코드와 어긋나는 변경을 했다면 같은 PR에서 문서도 갱신한다.
- **PR 생성 후 autofix · automerge**: PR을 올리면 CI 체크(`verify`, `e2e` 및 배포 스모크)를 끝까지 감시하고, 실패가 발생하면 원인을 수정해 재푸시(autofix)한다. 모든 필수 체크가 통과하면 머지하고 브랜치를 정리(automerge)한다.

## 새 Remote 추가 절차

**Remote 앱 생성/추가 요청이 오면 반드시 `add-remote-app` skill(`.claude/skills/add-remote-app/SKILL.md`)을 먼저 구동하고 그 절차를 따른다** — 어떤 표현이든("remote app 만들어줘", "리모트 앱 추가", "new MF remote" 등) 해당하며, skill 없이 아래 요약만으로 진행하지 말 것.

1. `packages/remote-compute`를 미러링해 패키지 생성 — rsbuild.config.ts(`name`, `exposes`, singleton `shared`, `dts: false`, 고유 포트, `dev.assetPrefix`), async boundary 엔트리, exposed 모듈에 `import './index.css'`.
2. `public/remotes.manifest.json`에 앱 엔트리 추가 — **호스트 코드 수정 없음**. 아이콘이 새 이름이면 `src/components/shared/appIcons.ts`의 `appIconMap`(+ `getAppIconColor` 틴트)에 추가.
3. 배포 시: 새 Vercel 프로젝트(root: 해당 패키지), CORS 헤더 유지(vercel.json), `ASSET_PREFIX` env 설정 후 manifest의 `entryUrl` 갱신.

상세 문서: [packages/REMOTES.md](./packages/REMOTES.md)
