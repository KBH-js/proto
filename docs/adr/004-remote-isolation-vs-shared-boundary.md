# ADR-004: Remote 격리 경계와 MF 공유 경계, 그리고 기계적 스타일 가드레일

- **상태**: 채택 (Accepted)
- **작성일**: 2026-11-28
- **관련 파일**: [`rsbuild.config.ts`](../../rsbuild.config.ts), [`packages/shared/LiquidGlass.tsx`](../../packages/shared/LiquidGlass.tsx), [`packages/shared/glass.css`](../../packages/shared/glass.css), [`packages/shared/glassFilters.ts`](../../packages/shared/glassFilters.ts), [`packages/remote-network/src/NetworkApp.tsx`](../../packages/remote-network/src/NetworkApp.tsx), [`packages/remote-compute/src/ComputeApp.tsx`](../../packages/remote-compute/src/ComputeApp.tsx), [`packages/remote-network/src/index.css`](../../packages/remote-network/src/index.css), [`packages/remote-compute/src/index.css`](../../packages/remote-compute/src/index.css), [`packages/remote-network/src/data/networkApi.ts`](../../packages/remote-network/src/data/networkApi.ts), [`eslint-rules/no-raw-colors.js`](../../eslint-rules/no-raw-colors.js), [`eslint-rules/no-raw-px.js`](../../eslint-rules/no-raw-px.js), [`eslint.config.js`](../../eslint.config.js)

---

## Context (배경 및 문제)

Module Federation 기반 마이크로 프론트엔드에서 가장 흔한 실패 모드는 **"무엇을 공유하고 무엇을 복제·격리할 것인가"**의 경계가 흐려지는 것이다.

- **과도한 공유(Over-sharing)**: TanStack Query, i18n, 도메인 상태 스토어, 공용 UI 패키지까지 모두 MF 싱글톤으로 묶으면 라이브러리 마이너 업그레이드나 캐시 키 변경이 전체 앱 동시 배포를 강제하는 **분산 모놀리스(Distributed Monolith)**로 퇴화한다.
- **과소 공유(Under-sharing)**: 반대로 React 런타임이나 전역 SVG `<defs>` 필터처럼 문서 전체에 단일 인스턴스여야 하는 리소스를 공유하지 않으면 Hooks 충돌, 중복 SVG ID(`#lg-refract`) 충돌, 비일관적 시각 재질 문제가 발생한다.
- **문서 기반 스타일 규약의 붕괴**: 여러 패키지와 AI 에이전트가 병렬로 코드를 작성하는 환경에서 "원시 hex 컬러나 `text-[10px]`를 쓰지 말자"는 구두·문서 규약은 빠르게 침식된다.

---

## Decision (결정)

### 1. 의도적 공유 vs. 격리 경계 매트릭스

| 계층 / 관심사 | 배치 전략 | 근거 |
| --- | --- | --- |
| **`react`, `react-dom`** | **MF 싱글톤 공유** (`requiredVersion: '^19.0.0'`) | 단일 React Fiber 트리·Hooks 디스패처·Suspense/ErrorBoundary 연동의 필수 전제 조건 |
| **`@proto/shared/glass`** (`LiquidGlass.tsx`, `glassFilters.ts`, `glass.css`) | **MF 싱글톤 공유** (`requiredVersion: false`) | 문서 전체에 단 하나의 `<svg id="lg-filter-defs">` 필터 그래프(`#lg-refract`, `#lg-refract-chroma`)와 단일 순수 CSS 토큰 계약을 유지. `glass.css`는 Tailwind 지시어 없는 순수 CSS + 리터럴 폴백으로 작성되어 standalone Remote에서도 이식 가능 |
| **`@tanstack/react-query` (`QueryClient`)** | **Remote 로컬 소유 (비공유)** | 각 Remote가 자체 캐시 수명·재시도 정책(`retry: 0`, `staleTime: 30_000`)과 장애 주입 리셋(`qc.resetQueries()`)을 독립 통제. 실제로 `remote-network`와 `remote-compute` 모두 `queryKey: ['summary']`를 사용하므로 공유 시 캐시 키가 즉시 충돌함 |
| **i18n 사전 (`src/i18n.ts`)** | **Remote 로컬 소유 + Host 로케일 브리지** | 도메인 문구 사전은 각 Remote가 독립 배포·수정하고, 활성 언어(`'ko' \| 'en'`)만 `window.__PROTO_LOCALE__` + `host:locale-changed` 이벤트로 수신 |
| **폴링 게이트 (`src/polling.ts`)** | **Remote 로컬 어댑터 복제 (~60 LOC)** | 공유 런타임 패키지 의존성 없이 `host:visibility-changed` + `document.hidden`만 구독하여 독립 빌드·배포 유지 |
| **CSS 변수 테마 스코프 & Tailwind 토큰** | **Remote 스코프 공통 변수 계약(`--remote-*`) + 로컬 `src/theme.js`** | `.remote-network`와 `.remote-compute` 루트 클래스에 **동일한 `--remote-*` 시맨틱 변수명**을 space-separated RGB 채널로 스코핑한다. 여러 원격 앱이 호스트 `<head>`에 같은 Tailwind 클래스(`.bg-surface`, `.text-body` 등)를 주입하더라도 변수 계약이 일치해 로드 순서에 무관하게 충돌하지 않으며, 각 루트에서 도메인별 accent(indigo vs. violet)가 독립 해석되고 호스트 `.dark` 조상 클래스에 자동 반응한다(`accent`는 원격 외부 호스트 크롬을 위해 `#0A84FF` 폴백 포함). `html`/`body` 전역 규칙은 `standalone.css`로 분리. 각 Remote가 로컬 `theme.js` 사본을 품어 Vercel 독립 루트 빌드 가능 |
| **데이터 트랜스포트 (`networkApi.ts`, `computeApi.ts`)** | **Remote 로컬 이형(Isomorphic) 파사드** | standalone 실행에서는 MSW Service Worker(`__PROTO_NET_MSW__` / `__PROTO_COMPUTE_MSW__`)를 통한 실제 `fetch('/api/*')` 수행, cross-origin SW 등록이 불가능한 Host 임베드 실행에서는 동일한 인메모리 `db`로 자동 폴백 |

### 2. 문서가 아닌 커스텀 ESLint 룰로 디자인 토큰 규약 기계적 강제

[`eslint.config.js`](../../eslint.config.js)에 두 개의 로컬 규칙을 `'error'` 수준으로 등록해, PR과 로컬 검증 단계에서 위반 코드를 기계적으로 차단한다.

1. **`local/no-raw-colors`** ([`eslint-rules/no-raw-colors.js`](../../eslint-rules/no-raw-colors.js))
   - `.ts`/`.tsx`의 AST `Literal`과 `TemplateElement`를 검사해 hex(`#rgb`~`#rrggbbaa`) 및 함수형 컬러(`rgb()`, `rgba()`, `hsl()`, `hsla()`) 리터럴을 차단한다.
   - 원시 컬러 값은 CSS 토큰 정의 파일(`index.css`, `glass.css`)이나 토큰 소스(`packages/shared/theme.js`)에만 위치할 수 있다.
   - 정당한 예외(예: 콘솔 `%c` 스타일 배너를 출력하는 `src/store/toastStore.ts`)는 규칙을 약화하지 않고 `eslint.config.js`의 파일 단위 override로 명시적 관리한다.
2. **`local/no-raw-px`** ([`eslint-rules/no-raw-px.js`](../../eslint-rules/no-raw-px.js))
   - Tailwind arbitrary px 브래킷 문법(`[-?\d*\.?\d+px]`, 예: `text-[10px]`, `w-[52px]`)을 차단한다.
   - 크기는 공유 스케일 토큰(`text-2xs`, `text-3xs`, `max-w-56` 등) 또는 불가피한 경우 `rem` arbitrary 값으로만 작성하도록 강제한다. 창 지오메트리·드래그 델타 등 런타임 픽셀 수치 연산은 의도적으로 검사 대상에서 제외한다.

---

## Alternatives Considered (검토한 대안과 트레이드오프)

| 대안 | 장점 | 기각 이유 |
| --- | --- | --- |
| **`@tanstack/react-query`, i18n, polling까지 전부 MF 싱글톤 공유** | 번들 중복 최소화와 코드 중복 제거 | Remote 간 `queryKey` 네임스페이스 충돌, 단일 버전 강제(독립 업그레이드 불가), Host-Remote 간 배포 강결합 유발 |
| **모든 스타일을 Shadow DOM으로 격리** | CSS 누수 100% 차단 | Tailwind 유틸리티 주입·Host `.dark` 클래스 상속·Liquid Glass `backdrop-filter` 및 모달/포털 연동 복잡도가 과도하게 상승 |
| **Remote가 모노레포 루트 `@proto/shared/theme`를 직접 참조** | 토큰 사본 제거 | 각 Remote를 별도 Vercel 프로젝트(root: `packages/remote-*`)로 독립 배포할 때 상위 워크스페이스 의존성 해결과 빌드 결합이 발생 |
| **디자인 토큰 규약을 `AGENTS.md` 문서와 코드 리뷰로만 관리** | 커스텀 ESLint 룰 작성·유지 비용 없음 | 병렬 개발 및 AI 에이전트 코드 생성 환경에서 누락·표류가 반복되어 리뷰 비용만 증가 |

---

## Consequences (결과 및 제약)

### 긍정적 결과
- **진정한 독립 배포(Zero-Coupling Independent Deploy)**: 각 Remote는 `react`/`react-dom` 메이저 버전 계약만 지키면 자체 TanStack Query 버전, 캐시 전략, 사전, API 모킹, 컬러 팔레트를 Host 재배포 없이 독립 릴리스할 수 있다.
- **단일 시각 표면 & 다크 모드 자동 동기화**: `@proto/shared/glass` 싱글톤으로 필터 중복을 막고, `.remote-*` CSS 변수 스코프로 Host document 오염 없이 `.dark` 토글에 즉각 반응한다.
- **규약 위반의 조기 차단**: raw 컬러 및 raw px 유입이 리뷰 단계가 아닌 작성·CI 단계(`pnpm lint`)에서 즉시 실패하므로, 다중 패키지 전반의 테마 신뢰성과 폰트 스케일링 접근성이 기계적으로 유지된다.

### 제약 및 운영 주의사항
- **의도된 소량 코드 중복 감수**: `polling.ts`, `i18n.ts` 브리지 보일러플레이트, `src/theme.js` 사본이 Remote마다 존재한다. 이는 결합도를 낮추기 위한 의도적 트레이드오프이며, 새 Remote 생성 시 `.claude/skills/add-remote-app/SKILL.md` 스캐폴딩으로 드리프트를 통제한다.
- **exposed CSS import 규약 필수**: 각 Remote의 exposed 엔트리(`NetworkApp.tsx`, `ComputeApp.tsx`)가 `./index.css`를 직접 import해야 하며, `standalone.css`는 절대 exposed 모듈 그래프에 포함되어서는 안 된다.
- **단일 번들 크기 소폭 증가**: `@tanstack/react-query`가 Remote마다 번들링되므로 총 전송 바이트가 소폭 늘어나지만, Remote는 창을 열 때 lazy 로드되므로 초기 Host 부팅 성능에는 영향이 없다.

---

## Evidence in Codebase (코드 근거)

- Host MF 싱글톤 선언(`react`, `react-dom`, `@proto/shared/glass`): [`rsbuild.config.ts`](../../rsbuild.config.ts)
- Remote MF 싱글톤 선언(`@tanstack/react-query` 의도적 비공유): [`packages/remote-network/rsbuild.config.ts`](../../packages/remote-network/rsbuild.config.ts), [`packages/remote-compute/rsbuild.config.ts`](../../packages/remote-compute/rsbuild.config.ts)
- 공유 Liquid Glass 컴포넌트, 순수 CSS 재질, 1회성 SVG 필터 주입: [`packages/shared/LiquidGlass.tsx`](../../packages/shared/LiquidGlass.tsx), [`packages/shared/glass.css`](../../packages/shared/glass.css), [`packages/shared/glassFilters.ts`](../../packages/shared/glassFilters.ts)
- Remote 내부 독립 `QueryClient` 및 루트 CSS 스코프/Container Query: [`packages/remote-network/src/NetworkApp.tsx`](../../packages/remote-network/src/NetworkApp.tsx), [`packages/remote-compute/src/ComputeApp.tsx`](../../packages/remote-compute/src/ComputeApp.tsx)
- 스코프 CSS 변수 테마 토큰 및 standalone 전역 CSS 분리: [`packages/remote-network/src/index.css`](../../packages/remote-network/src/index.css), [`packages/remote-compute/src/index.css`](../../packages/remote-compute/src/index.css), [`packages/remote-network/src/standalone.css`](../../packages/remote-network/src/standalone.css)
- Remote 로컬 i18n + Host 로케일 브리지: [`packages/remote-network/src/i18n.ts`](../../packages/remote-network/src/i18n.ts)
- MSW / 인메모리 이형 트랜스포트 파사드: [`packages/remote-network/src/data/networkApi.ts`](../../packages/remote-network/src/data/networkApi.ts), [`packages/remote-compute/src/data/computeApi.ts`](../../packages/remote-compute/src/data/computeApi.ts)
- 커스텀 ESLint 토큰 가드레일 및 config 연결: [`eslint-rules/no-raw-colors.js`](../../eslint-rules/no-raw-colors.js), [`eslint-rules/no-raw-px.js`](../../eslint-rules/no-raw-px.js), [`eslint.config.js`](../../eslint.config.js)
