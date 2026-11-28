# ADR-003: 2D 기하학 가림 판정 기반 가시성 게이트 폴링

- **상태**: 채택 (Accepted)
- **작성일**: 2026-11-28
- **관련 파일**: [`src/utils/windowGeometry.ts`](../../src/utils/windowGeometry.ts), [`src/federation/hostBridge.ts`](../../src/federation/hostBridge.ts), [`src/global.d.ts`](../../src/global.d.ts), [`packages/remote-network/src/polling.ts`](../../packages/remote-network/src/polling.ts), [`packages/remote-compute/src/polling.ts`](../../packages/remote-compute/src/polling.ts), [`packages/remote-network/src/NetworkApp.tsx`](../../packages/remote-network/src/NetworkApp.tsx), [`packages/remote-compute/src/ComputeApp.tsx`](../../packages/remote-compute/src/ComputeApp.tsx)

---

## Context (배경 및 문제)

클라우드 관리 대시보드(`remote-network`, `remote-compute`)는 네트워크, 라우터, 플로팅 IP, 서버 인스턴스, 하이퍼바이저, 플레이버 등 복수의 리소스 상태 쿼리를 5초 주기(`POLLING_INTERVAL_MS = 5_000`)로 폴링한다. 다중 창 데스크톱 환경에서는 사용자가 여러 대시보드 창을 동시에 열어 둔 채 작업한다.

무조건적인 5초 폴링은 다음 문제를 야기한다.

1. **비가시 창에서의 네트워크·CPU 낭비**: 작업 표시줄로 최소화된 창, 최대화된 상위 창이나 여러 겹의 다른 창 뒤에 사실상 완전히 가려진 창, 또는 백그라운드 브라우저 탭에 있는 창까지 5초마다 모든 리소스 쿼리를 발행하면 API 호출량과 클라이언트 재렌더링 비용이 열린 창 수에 비례해 폭증한다.
2. **단순 겹침 합산의 오탐(False Positive)**: 대상 창 위에 두 개의 상위 창이 *서로 겹친 채* 놓여 있을 때 각 교집합 면적을 단순 합산하면 겹친 영역이 중복 계상되어, 실제로는 50%만 가려졌는데 100% 가려진 것으로 오판할 수 있다.
3. **MF 경계 너머의 상태 전달**: Remote는 독립 빌드이므로 Host의 Zustand 스토어(`useWindowStore`)를 직접 import할 수 없다. 동시에 Remote는 Host 없이 standalone 모드로 단독 실행될 때도 정상적으로 폴링 게이트가 동작해야 한다.

---

## Decision (결정)

1. **정확한 2D 사각형 합집합 기반 가림 비율 계산 (`computeCoveredRatio`)**
   - [`src/utils/windowGeometry.ts`](../../src/utils/windowGeometry.ts)에서 대상 창 사각형과 그보다 `zIndex`가 높고 최소화되지 않은 상위 창들(`occluders`)의 교집합을 구한 뒤, **X-좌표 스위프 라인(sweep-line) + Y-구간 병합(interval merge)**으로 정확한 합집합 면적을 계산한다.
   - 이로써 상위 창끼리 서로 겹쳐 있더라도 동일 면적이 절대 중복 계상되지 않으며, 반환값은 정확히 `0..1` 범위의 가림 비율이 된다.
   - `OCCLUSION_THRESHOLD = 0.85` (85% 이상 가려짐)를 임계치로 채택해, 모서리가 살짝 드러난 실질적 비가시 창까지 폴링을 멈추되, 나란히 스냅하거나 일부만 겹쳐 내용을 모니터링하는 창은 폴링을 유지한다.
2. **명확한 우선순위의 창별 가시성 판정 (`computeWindowVisibility`)**
   - 각 창에 대해 다음 우선순위로 `{ visible, reason }`을 결정한다:
     1. `documentHidden === true` → `{ visible: false, reason: 'background' }`
     2. `win.isMinimized === true` → `{ visible: false, reason: 'minimized' }`
     3. `computeCoveredRatio(...) >= 0.85` → `{ visible: false, reason: 'occluded' }`
     4. 그 외 → `{ visible: true, reason: 'visible' }`
3. **Host → Remote 디커플드 브리지 (`hostBridge.ts`)**
   - [`initHostBridge()`](../../src/federation/hostBridge.ts)가 `useWindowStore` 구독과 `document`의 `visibilitychange` 이벤트를 단일 `syncVisibility()` 핸들러로 묶는다.
   - `visibilityEqual()`로 이전 스냅샷과 구조적 동등성을 비교해, 창을 몇 픽셀 움직였더라도 가시성(`visible`/`reason`)이 바뀌지 않았으면 이벤트를 발행하지 않는다.
   - 변경이 발생한 경우에만 `window.__PROTO_APP_VISIBILITY__` 전역 스냅샷을 갱신하고 `CustomEvent('host:visibility-changed', { detail: { visibility } })`를 발행한다. 전역 스냅샷 시드 덕분에 이벤트 발행 이후 뒤늦게 마운트되는 Remote도 첫 렌더부터 정확한 초기 상태를 읽는다.
4. **Remote 측 `useSyncExternalStore` + TanStack Query 게이트**
   - 각 Remote의 [`polling.ts`](../../packages/remote-network/src/polling.ts)([compute 측](../../packages/remote-compute/src/polling.ts))는 `useSyncExternalStore`로 `host:visibility-changed`와 네이티브 `document` `visibilitychange`를 함께 구독한다.
   - `useWindowPollingGate(appId, outage)`는 `reason === 'visible' && !outage`일 때만 `refetchInterval: 5_000`, 그 외(`occluded` / `minimized` / `background` / `outage`)에는 `refetchInterval: false`를 산출한다.
   - 산출된 게이트 상태를 `PollingGateContext`로 하위에 전파하여 대시보드 상단 쿼리(`summary`, `networks`/`servers`)와 탭 내부 쿼리(`routers`, `floatingIps`, `hypervisors`, `flavors`)가 일관되게 폴링을 중지·재개한다. Host가 없는 standalone 실행에서는 `__PROTO_APP_VISIBILITY__`가 미정의이므로 `'visible'`로 폴백하고 브라우저 탭의 `document.hidden`만 반영한다.

---

## Alternatives Considered (검토한 대안과 트레이드오프)

| 대안 | 장점 | 기각 이유 |
| --- | --- | --- |
| **TanStack Query 기본 `refetchIntervalInBackground: false`만 사용** | 추가 코드 0줄 | 브라우저 탭 단위(`document.hidden`)만 감지하며, 셸 내부의 창 최소화나 상위 창 가림(`occluded`)은 전혀 인지하지 못함 |
| **브라우저 `IntersectionObserver` (v2 occlusion 포함)** | DOM 레벨 자동 감지 | `IntersectionObserver v2`의 가림 감지(`trackVisibility`)는 사양 지원 편차와 성능 제약이 크고, v1은 형제 창 z-index 가림을 감지하지 못함 |
| **상위 창별 교집합 면적 단순 합산** | 구현이 5줄 이내로 단순 | 상위 창이 2개 이상 겹칠 때 교집합이 중복 합산되어 실제보다 과도한 가림 비율이 산출됨 |
| **Host `useWindowStore`를 MF 싱글톤으로 공유하거나 props로 전달** | 이벤트 브리지 없이 직접 참조 | Remote 빌드가 Host 스토어 스키마·Zustand 버전에 강결합되며, 인자 없는 독립 엔트리(`NetworkApp()`) 계약과 standalone 실행성이 깨짐 |

---

## Consequences (결과 및 제약)

### 긍정적 결과
- **비가시 창 트래픽·연산 절감**: 최소화되거나 85% 이상 가려진 대시보드 창의 모든 5초 폴링 타이머가 즉시 해제되어 불필요한 요청과 리렌더링을 차단하며, 창을 복원하거나 포커스하면 즉시 폴링이 재개된다.
- **제로 스토어 결합**: Remote는 Host의 내부 상태 관리 라이브러리(Zustand)나 창 모델(`WindowState`)을 전혀 알지 못한 채 표준 DOM 이벤트(`CustomEvent`)와 최소 전역 계약(`window.__PROTO_APP_VISIBILITY__`)만으로 연동된다.
- **높은 테스트 가능성 및 관측성**: [`computeCoveredRatio`](../../src/utils/windowGeometry.ts)와 [`computeWindowVisibility`](../../src/utils/windowGeometry.ts)가 순수 함수이므로 단위 테스트로 복잡한 다중 창 겹침 시나리오를 결정적으로 검증할 수 있고, 각 Remote 툴바 배지(`data-testid="polling-gate-badge"`)와 [`FederationInspectorApp`](../../src/apps/FederationInspectorApp.tsx)에서 게이트 상태를 실시간으로 확인할 수 있다.

### 제약 및 운영 주의사항
- **앱 ID 단위 키 매핑**: `computeWindowVisibility()`의 결과 맵은 현재 `componentType`을 키로 사용한다(이 셸은 앱당 싱글 인스턴스 창 모델). 향후 동일 Remote의 다중 인스턴스 창을 허용할 경우 `windowId` 기반 매핑으로 확장해야 한다.
- **계산 복잡도**: 창 개수를 $N$이라 할 때 스위프 라인은 최악 $O(N^2 \log N)$이지만, 데스크톱 셸에서 동시에 열리는 창 수는 소수($N \le 20$)이고 실제 상태 변화(`visibilityEqual`)가 있을 때만 브로드캐스트하므로 프레임 예산에 미치는 영향은 무시할 수준이다.
- **전역 계약 관리**: `host:visibility-changed` 이벤트 이름과 `VisibilityReason` 리터럴 집합(`'visible' | 'minimized' | 'occluded' | 'background'`)은 [`src/global.d.ts`](../../src/global.d.ts)와 각 Remote `polling.ts` 간의 암묵적 프로토콜이므로 변경 시 양쪽 동기화가 필요하다.

---

## Evidence in Codebase (코드 근거)

- X-스위프 라인 2D 합집합 가림 비율(`computeCoveredRatio`), `OCCLUSION_THRESHOLD = 0.85`, 우선순위 판정(`computeWindowVisibility`): [`src/utils/windowGeometry.ts`](../../src/utils/windowGeometry.ts)
- 스토어/탭 가시성 구독, 동등성 필터(`visibilityEqual`), `host:visibility-changed` 발행: [`src/federation/hostBridge.ts`](../../src/federation/hostBridge.ts)
- Host→Remote 브리지 전역 타입 계약: [`src/global.d.ts`](../../src/global.d.ts)
- Remote 측 `useSyncExternalStore` 구독 및 `PollingGateContext`: [`packages/remote-network/src/polling.ts`](../../packages/remote-network/src/polling.ts), [`packages/remote-compute/src/polling.ts`](../../packages/remote-compute/src/polling.ts)
- TanStack Query `refetchInterval` 연동 및 상태 배지 표시: [`packages/remote-network/src/NetworkApp.tsx`](../../packages/remote-network/src/NetworkApp.tsx), [`packages/remote-compute/src/ComputeApp.tsx`](../../packages/remote-compute/src/ComputeApp.tsx), [`packages/remote-network/src/components/ResourceTabs.tsx`](../../packages/remote-network/src/components/ResourceTabs.tsx), [`packages/remote-compute/src/components/ResourceTabs.tsx`](../../packages/remote-compute/src/components/ResourceTabs.tsx)
