# ADR-001: 런타임 매니페스트 기반 동적 Module Federation과 싱글톤 Fail-Fast 경계

- **상태**: 채택 (Accepted)
- **작성일**: 2026-11-28
- **관련 파일**: [`rsbuild.config.ts`](../../rsbuild.config.ts), [`public/remotes.manifest.json`](../../public/remotes.manifest.json), [`src/federation/catalog.ts`](../../src/federation/catalog.ts), [`src/federation/runtime.ts`](../../src/federation/runtime.ts), [`src/registry/appRegistry.ts`](../../src/registry/appRegistry.ts), [`src/main.tsx`](../../src/main.tsx), [`src/components/shared/BootScreen.tsx`](../../src/components/shared/BootScreen.tsx)

---

## Context (배경 및 문제)

다수의 독립 마이크로 프론트엔드(Remote)를 하나의 웹 데스크톱 셸(Host)에 통합하는 아키텍처에서는 두 가지 운영 요구가 정면으로 충돌한다.

1. **환경별 주소 분리와 호스트 재빌드 제거**: 로컬 개발(`localhost:5003`, `localhost:5004`), 프리뷰, 프로덕션 SaaS, 고객사 온프레미스 환경마다 각 Remote의 배포 URL(`mf-manifest.json`)이 다르다. Host 빌드 설정(`remotes` 키)이나 빌드 타임 환경 변수에 URL을 고정하면, Remote가 신규 추가되거나 도메인이 바뀔 때마다 Host까지 다시 빌드·재배포해야 한다.
2. **부팅 회복탄력성(Graceful Degradation)과 React 런타임 정합성**: Remote 카탈로그 엔드포인트가 일시적으로 장애를 겪더라도 Host 자체의 로컬 앱(`about`, `resume`, `inspector`)은 정상 기동되어야 한다. 반대로 `react` / `react-dom` 공유 스코프의 버전 불일치나 중복 로드는 Hooks 디스패처 충돌과 예측 불가능한 상태 손상을 유발하므로, 조용히 넘어가기보다 로드 경계에서 명확히 실패(fail-fast)해야 한다.

---

## Decision (결정)

1. **빌드 타임 Remote 선언 0건 (Zero Build-Time Remotes)**
   - Host의 [`rsbuild.config.ts`](../../rsbuild.config.ts)에는 `remotes` 키를 두지 않는다. `pluginModuleFederation`은 오직 MF 런타임 인스턴스 생성과 `shared` 스코프(`react`, `react-dom`, `@proto/shared/glass`) 구성을 위해서만 존재한다.
2. **부팅 시 런타임 매니페스트 조회·검증·등록**
   - 부팅 시 [`App.tsx`](../../src/App.tsx)가 [`initializeAppRegistry()`](../../src/registry/appRegistry.ts)를 호출해 `/remotes.manifest.json`을 `cache: 'no-store'`로 조회한다([`fetchAppCatalog()`](../../src/federation/catalog.ts)).
   - 스키마(`version: number`, `apps[]`, 그리고 `type === 'remote'` 항목의 `remote.{name, module, entryUrl}`)를 런타임에서 검증하고, [`resolveEntryUrl()`](../../src/federation/catalog.ts)로 개발 환경에서는 `devEntryUrl`, 프로덕션에서는 `entryUrl`을 선택한다.
   - 검증된 목록을 [`registerAppRemotes()`](../../src/federation/runtime.ts)로 넘겨 `@module-federation/enhanced/runtime`의 `registerRemotes()`를 호출하고, Zustand 레지스트리 스토어(`useAppRegistry`)에 병합해 `status`를 `'ready'`로 전이한다.
   - [`BootScreen`](../../src/components/shared/BootScreen.tsx)은 고정 타이머가 아니라 `useAppRegistry`의 `status !== 'loading'`(최소 120ms 깜빡임 방지 floor 포함)을 게이트로 사용해 데스크톱을 노출한다.
3. **카탈로그 실패 시 로컬 전용 모드 강등(Degraded Mode)**
   - 매니페스트 fetch 실패, 비-2xx 응답, 또는 잘못된 JSON 구조가 발생하면 `initializeAppRegistry()`는 예외를 삼키고 `useAppRegistry` 상태를 `'degraded'`로 전환한다.
   - 정적으로 시드된 로컬 앱(`about`, `resume`, `inspector`)은 그대로 유지되며, 사용자에게는 오류 토스트(`error.catalogFailed`)와 콘솔 로거(`federationLogger.moduleFailed`)로 상태를 알린다.
   - 개발 중 HMR로 레지스트리 모듈이 재생성되더라도 스토어 상태 기반 멱등성(`status !== 'loading'`)과 `import.meta.webpackHot` 자가 복구 훅을 통해 Remote 엔트리가 유실되지 않도록 보장한다.
4. **React / ReactDOM 싱글톤 Fail-Fast 및 Async Boundary 강제**
   - Host와 모든 Remote의 `rsbuild.config.ts`에서 `react`와 `react-dom`을 `{ singleton: true, requiredVersion: '^19.0.0' }`로 동일하게 선언해 단일 React 인스턴스를 강제하고 메이저 버전 불일치 시 로드 경계에서 즉시 감지한다.
   - Host와 Remote의 모든 엔트리(`main.tsx`)는 `import('./bootstrap')` 한 줄로 구성된 Async Boundary를 강제하여, 공유 스코프 협상이 완료되기 전에 React가 Eager 로드되어 `loadShareSync failed` 오류가 발생하는 것을 원천 차단한다.

---

## Alternatives Considered (검토한 대안과 트레이드오프)

| 대안 | 장점 | 기각 이유 |
| --- | --- | --- |
| **빌드 타임 `remotes` + 환경 변수 주입** | 설정이 단순하고 번들러가 정적으로 Remote 이름을 검증 가능 | 환경별(온프레미스·스테이징·프로덕션) URL 변경이나 신규 Remote 추가마다 Host를 재빌드·재배포해야 함 |
| **`<iframe>` 기반 마이크로 앱 통합** | 완전한 JS/CSS/런타임 격리, React 버전 자유도 | 다중 창 드래그·스냅·z-index·오버레이(Liquid Glass, 툴팁, 컨텍스트 메뉴) 통합이 부자연스럽고, 상태 동기화가 직렬화(`postMessage`)에 묶임 |
| **모노레포 내 npm 패키지 빌드 타임 통합** | 타입 안전성과 단일 번들 최적화 | 10개 이상 마이크로 앱의 배포 주기가 Host 릴리스에 강결합되어 독립 배포 불가 |
| **React 비-싱글톤(각 Remote 자체 번들링)** | Remote별 독립 React 업그레이드 가능 | Host 트리 내부에 Remote 컴포넌트를 직접 마운트할 때 다중 React 인스턴스로 인해 Hooks·Context·Suspense 경계가 깨짐 |

---

## Consequences (결과 및 제약)

### 긍정적 결과
- **Host 무재빌드 확장**: [`public/remotes.manifest.json`](../../public/remotes.manifest.json) 수정만으로 Remote 추가·URL 이전·롤백이 가능하며, 신규 Remote 추가 시 Host 소스 코드를 건드릴 필요가 없다(새 아이콘 이름 추가 등 UI 메타데이터 확장 제외).
- **운영 관측성 확보**: 모든 등록과 로드(`loadRemoteComponent`)가 [`src/federation/runtime.ts`](../../src/federation/runtime.ts) 단일 경유점을 통과하므로, [`useFederationStore`](../../src/store/federationStore.ts)를 통해 실제 fetch+eval 소요 시간(ms), 로드 횟수, dev/prod/chaos 출처를 Federation Inspector에 실시간 노출할 수 있다.
- **장애 격리**: 카탈로그 서버 장애가 셸 전체 크래시로 전파되지 않고 로컬 앱 가용성을 유지한다.

### 제약 및 운영 주의사항
- **초기 부팅 네트워크 홉 1회 추가**: 부팅 시 `/remotes.manifest.json` 요청(`cache: 'no-store'`)이 선행되므로, Host 배포 환경에서 해당 정적 파일의 지연 시간이 낮게 유지되어야 한다.
- **타입 검증의 런타임 이동**: 빌드 타임 Remote 선언과 MF DTS 생성(`dts: false`)을 껐기 때문에 Remote 노출 모듈의 default export 유효성은 [`loadRemoteComponent()`](../../src/federation/runtime.ts)에서 런타임 체크(`typeof mod.default !== 'function'`)와 E2E/스모크 테스트로 보완해야 한다.
- **React 메이저 버전 동조**: Host와 모든 Remote는 `^19.0.0` 범위 내에서 React 메이저 버전을 맞춰야 한다.
- **Async Boundary 규칙 준수**: 새 Remote 스캐폴딩 시 `main.tsx`의 동적 `import('./bootstrap')` 경계를 어기면 즉시 부팅 에러가 발생한다.

---

## Evidence in Codebase (코드 근거)

- Host MF 설정 (빌드 타임 `remotes` 부재, `react`/`react-dom` 싱글톤): [`rsbuild.config.ts`](../../rsbuild.config.ts)
- 런타임 앱 카탈로그 매니페스트: [`public/remotes.manifest.json`](../../public/remotes.manifest.json)
- 매니페스트 fetch, 스키마 검증, `devEntryUrl`/`entryUrl` 분기: [`src/federation/catalog.ts`](../../src/federation/catalog.ts)
- `registerRemotes` / `loadRemote` 단일 경유점 및 텔레메트리 기록: [`src/federation/runtime.ts`](../../src/federation/runtime.ts)
- 정적 로컬 시드, 비동기 Remote 병합, `'degraded'` 강등 및 HMR 자가 복구: [`src/registry/appRegistry.ts`](../../src/registry/appRegistry.ts)
- 레지스트리 상태 기반 부트 게이트: [`src/components/shared/BootScreen.tsx`](../../src/components/shared/BootScreen.tsx)
- Async Boundary 엔트리: [`src/main.tsx`](../../src/main.tsx), [`packages/remote-network/src/main.tsx`](../../packages/remote-network/src/main.tsx)
- Remote 측 동일 싱글톤 선언(`requiredVersion: '^19.0.0'`): [`packages/remote-network/rsbuild.config.ts`](../../packages/remote-network/rsbuild.config.ts), [`packages/remote-compute/rsbuild.config.ts`](../../packages/remote-compute/rsbuild.config.ts)
