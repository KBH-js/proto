# ADR-002: React Compiler 환경에서의 창 단위 Remote 재시도 래퍼 상태 관리

- **상태**: 채택 (Accepted)
- **작성일**: 2026-11-28
- **관련 파일**: [`src/components/organisms/WindowFrame.tsx`](../../src/components/organisms/WindowFrame.tsx), [`src/components/shared/ErrorBoundary.tsx`](../../src/components/shared/ErrorBoundary.tsx), [`src/federation/runtime.ts`](../../src/federation/runtime.ts), [`rsbuild.config.ts`](../../rsbuild.config.ts), [`src/apps/FederationInspectorApp.tsx`](../../src/apps/FederationInspectorApp.tsx)

---

## Context (배경 및 문제)

Remote 마이크로 프론트엔드는 독립적으로 배포되므로, 사용자가 창을 여는 시점에 네트워크 단절이나 직전 재배포로 인한 구버전 청크 404가 발생할 수 있다. 이 셸은 각 창의 Remote 컴포넌트를 `React.lazy(() => loadRemoteComponent(...))`로 로드하고 창별 [`ErrorBoundary`](../../src/components/shared/ErrorBoundary.tsx)로 격리해, 실패한 창만 "다시 시도(Try Again)"로 복구하는 흐름을 제공한다.

그러나 단순한 재시도 구현은 두 개의 캐시 계층과 하나의 컴파일러 최적화 경계에 부딪힌다.

1. **MF 런타임의 실패 컨테이너 캐싱**: `loadRemote()`가 한 번 실패하면 Module Federation 런타임이 실패한 컨테이너/스냅샷을 내부에 캐시한다. 동일 이름으로 다시 `loadRemote()`를 호출해도 네트워크를 재시도하지 않고 즉시 거부된다.
2. **`React.lazy`의 Rejected Promise 영구 캐싱**: `React.lazy`는 내부 로더가 반환한 Promise가 reject되면 해당 실패 결과를 영구 캐시한다. `ErrorBoundary`의 `hasError` 상태만 초기화해 같은 lazy 컴포넌트를 재렌더링하면 캐시된 rejection이 즉시 다시 throw되어 무한 에러 루프에 빠진다.
3. **React Compiler와 `useMemo` 기반 무효화 패턴의 충돌**: Host는 [`rsbuild.config.ts`](../../rsbuild.config.ts)에서 `babel-plugin-react-compiler`를 `pluginReact()` 앞에 등록해 앱 JSX/TSX 전반에 자동 메모이제이션을 적용한다. 흔히 쓰는 `useMemo(() => lazy(...), [remote, retryCount])`처럼 콜백 본문에서 직접 참조하지 않는 더미 카운터(`retryCount`)로 `useMemo` 재계산을 유도하는 패턴은 React Compiler의 정적 의존성 분석 및 자동 캐싱 최적화와 충돌하여, 재시도 시 새 lazy 래퍼가 생성되지 않고 캐시된 실패 래퍼가 재사용되는 회귀를 일으킨다.

이 문제는 실무에서 10개 이상의 패키지에 React Compiler를 점진 도입하며 2,400여 곳의 수동 메모이제이션을 제거할 때 겪었던 회귀 패턴과 본질적으로 같다. 당시 `react-hook-form`의 `watch()`가 컴파일러 자동 메모이제이션과 충돌해 입력 변경이 UI에 반영되지 않는 문제가 발생했고, 컴파일러가 추적할 수 있는 명시적 구독 모델(`useWatch()`)로 전환한 뒤 해당 패턴을 lint error로 승격해 재발을 차단한 바 있다. 마찬가지로 "재시도 시 반드시 새 인스턴스로 교체되어야 하는 객체"는 `useMemo`의 암묵적 재계산 힌트에 기대지 않고 React의 명시적 상태 전이로 모델링해야 한다.

---

## Decision (결정)

1. **창별 `React.lazy` 래퍼를 `useState`로 소유**
   - [`WindowFrame.tsx`](../../src/components/organisms/WindowFrame.tsx)는 Remote용 lazy 래퍼를 `useMemo`가 아닌 `useState`로 보관한다.
   - 초기 마운트 시 lazy initializer로 래퍼를 1회 생성하고, 영속화된 창(`localStorage` 복원)이 카탈로그 해결보다 먼저 마운트된 경우에는 `useEffect`의 `!remoteComponent` 단발성 가드로 최초 1회만 래퍼를 시드한다(진행 중이거나 재시도로 교체된 래퍼를 덮어쓰지 않는다).
2. **MF 컨테이너 강제 재등록 + 새 래퍼 상태 교체를 원자적 순서로 실행**
   - 사용자가 에러 카드의 "다시 시도"를 누르면 [`ErrorBoundary.handleRetry`](../../src/components/shared/ErrorBoundary.tsx)가 **먼저** `this.props.onRetry?.()`를 호출한 뒤 `this.setState({ hasError: false, error: null })`로 경계를 해제한다.
   - [`WindowFrame.handleRetry`](../../src/components/organisms/WindowFrame.tsx)는 다음 순서로 복구를 수행한다:
     1. [`forceRefreshRemote({ name: remote.name, entry: remote.entry })`](../../src/federation/runtime.ts)를 호출해 내부적으로 `registerRemotes([remote], { force: true })`를 실행, MF 런타임의 실패 컨테이너 캐시를 폐기하고 정상 매니페스트 URL로 재등록한다.
     2. `setRemoteComponent(() => lazy(() => loadRemoteComponent(...)))`로 새로운 `React.lazy` 래퍼 인스턴스를 상태에 저장한다. (함수를 state 값으로 저장하므로 functional updater 형태 `() => lazy(...)`를 사용한다.)
3. **기존 정상 창 무영향 보장**
   - `registerRemotes([remote], { force: true })`는 이후 발생하는 `loadRemote()` 호출의 컨테이너 조회만 초기화한다. 이미 React 트리에 마운트되어 실행 중인 다른 창(심지어 동일 Remote의 정상 인스턴스 포함)의 모듈 코드는 영향을 받지 않는다.
4. **규약 문서화 및 시연 경로 내장**
   - [`AGENTS.md`](../../AGENTS.md)와 [`CLAUDE.md`](../../CLAUDE.md)에 "실패한 remote 재시도 래퍼는 `useState`로 보관 (`useMemo` 금지)"을 필수 규칙으로 명시하고, [`FederationInspectorApp`](../../src/apps/FederationInspectorApp.tsx)의 장애 주입(`CHAOS_URL = 'https://chaos.invalid/mf-manifest.json'`)을 통해 복구 경로를 상시 검증 가능하게 유지한다.

---

## Alternatives Considered (검토한 대안과 트레이드오프)

| 대안 | 장점 | 기각 이유 |
| --- | --- | --- |
| **`useMemo(() => lazy(...), [remote, retryCount])`** | 별도 상태 업데이트 없이 파생 값처럼 표현 가능 | React Compiler가 콜백 내부에서 미참조된 `retryCount` 의존성을 최적화·캐싱하면서 재시도 시 새 lazy 래퍼가 생성되지 않는 회귀 위험 존재 |
| **`WindowFrame`에 `'use no memo'` 지시어 추가** | `useMemo` 패턴을 유지하면서 컴파일러 간섭 회피 | 드래그·리사이즈·포커스 전환이 빈번한 핵심 컴포넌트(`WindowFrame`) 전체에서 React Compiler 최적화를 포기하게 됨 |
| **창 전체에 `key={retryCount}`를 부여해 재마운트** | `ErrorBoundary`와 `lazy`가 한 번에 초기화됨 | `Rnd` 위치·크기 DOM 상태, 지니 애니메이션 상태, 프레임 크롬이 통째로 파괴되며 화면 깜빡임 유발 |
| **에러 시 `window.location.reload()` 유도** | 모든 런타임/모듈 캐시를 확실히 초기화 | 정상 작동 중인 다른 모든 창과 사용자의 작업 컨텍스트를 파괴하여 창 단위 장애 격리 원칙 위배 |

---

## Consequences (결과 및 제약)

### 긍정적 결과
- **React Compiler 호환성 보장**: `useState`의 상태 갱신은 React Compiler가 절대 생략할 수 없는 명시적 리액티브 전이이므로, 컴파일러 버전 업그레이드 이후에도 재시도 래퍼 교체가 결정적으로 보장된다.
- **정확한 창 단위 장애 격리**: 장애가 발생한 창만 새 컨테이너와 새 lazy 래퍼로 복구되며, 다른 창이나 셸 전체의 상태(열린 창 배치, 포커스, 토스트, 타 Remote 쿼리 캐시)는 그대로 유지된다.
- **영속 창 복원(Rehydration) 안전성**: 부팅 직후 카탈로그보다 먼저 복원된 Remote 창도 `remote`가 준비되는 즉시 1회 시드되어 "앱을 찾을 수 없음" 상태에 고착되지 않는다.

### 제약 및 운영 주의사항
- **호출 순서 불변 조건**: `ErrorBoundary`는 반드시 `onRetry()`(컨테이너 초기화 + `setRemoteComponent`)를 `setState({ hasError: false })`보다 먼저 호출해야 한다. 순서가 뒤바뀌면 경계가 해제되는 렌더에서 이전 실패 래퍼가 1회 더 평가된다.
- **React.lazy 래퍼를 state로 저장할 때의 함수 업데이터 주의**: `React.lazy`의 반환값 자체는 객체(`LazyExoticComponent`)이지만, 안전성과 일관성을 위해 `setRemoteComponent(() => lazy(...))` 형태를 유지한다.
- **로더 측 부작용 관리**: 재시도 시 `loadStartTime`과 `hasLoggedRef`도 함께 초기화해야 복구 완료 후 로드 시간 계측과 토스트 알림이 정확히 기록된다.

---

## Evidence in Codebase (코드 근거)

- `useState` 기반 lazy 래퍼, 영속 창 지연 시드 `useEffect`, `handleRetry` 구현: [`src/components/organisms/WindowFrame.tsx`](../../src/components/organisms/WindowFrame.tsx)
- `onRetry()` 선행 호출 후 에러 상태 초기화(`handleRetry`): [`src/components/shared/ErrorBoundary.tsx`](../../src/components/shared/ErrorBoundary.tsx)
- `registerRemotes([remote], { force: true })` 기반 캐시 무효화(`forceRefreshRemote`): [`src/federation/runtime.ts`](../../src/federation/runtime.ts)
- Host Babel + `babel-plugin-react-compiler` 설정 (`pluginReact()` 이전 등록): [`rsbuild.config.ts`](../../rsbuild.config.ts)
- 장애 주입(`CHAOS_URL`) 및 복구 시연 경로: [`src/apps/FederationInspectorApp.tsx`](../../src/apps/FederationInspectorApp.tsx)
- 실무 `react-hook-form` `watch()` → `useWatch()` 사례와 본 패턴의 연결 기록: [`src/i18n/locales/ko.ts`](../../src/i18n/locales/ko.ts)
