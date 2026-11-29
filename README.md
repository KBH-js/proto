# KBH-Desktop

[![CI](https://github.com/KBH-js/proto/actions/workflows/ci.yml/badge.svg)](https://github.com/KBH-js/proto/actions/workflows/ci.yml)

실무에서 설계한 마이크로 프론트엔드 웹 셸 아키텍처를 원본 코드 반출 없이 새로 구현한 인터랙티브 포트폴리오입니다.
단일 브라우저 창 안에서 다중 창 UI를 제공하고, 독립 배포된 원격 앱을 런타임 매니페스트로 동적 통합·격리합니다.

**Live Demo:** [kbh-desktop.vercel.app](https://kbh-desktop.vercel.app/)

## Preview

![KBH-Desktop Overview](./docs/assets/desktop-dark.png)

| 창 단위 장애 격리 및 복구 | 독립 원격 클라우드 대시보드 및 5초 폴링 게이트 |
| :---: | :---: |
| ![Fault Isolation & Recovery](./docs/assets/fault-recovery.png) | ![Cloud Dashboards & Polling Gate](./docs/assets/cloud-dashboards.png) |

## 주요 구현

- **런타임 동적 매니페스트 등록**: 호스트는 빌드 타임에 원격 앱을 선언하지 않습니다. 부팅 시 `remotes.manifest.json`을 조회해 Module Federation 2.x 런타임 API(`registerRemotes`)로 등록합니다. 온프레미스·SaaS 등 배포 환경별 주소 차이에 호스트 재빌드 없이 대응합니다.
- **창 단위 장애 격리 및 복구**: 개별 원격 앱의 로드·런타임 오류를 창별 `ErrorBoundary`로 격리합니다. 장애 복구 시 `registerRemotes(..., { force: true })`로 컨테이너 캐시를 초기화하고, 페이지 새로고침 없이 실패한 창만 다시 로드합니다.
- **단일 스토어 창 시스템**: 창 포커스, z-index 정규화, 최소화/최대화, 화면 가장자리 스냅, `localStorage` 배치 복원을 Zustand 단일 스토어(`windowStore`)로 일원화했습니다.
- **클라우드 리소스 대시보드 및 5초 폴링 게이트**: Network(:5003)와 Compute(:5004) 대시보드를 독립 배포 원격 앱으로 구성했습니다. TanStack Query 상태 쿼리 전체에 5초 폴링과 검색/상태 필터·텔레메트리 스파크라인을 적용하고, Compute 인스턴스 전원 제어(`Start`/`Stop`/`Reboot`)의 낙관적 업데이트·롤백, 가시성 게이트(`host:visibility-changed`), Compute ↔ Network 간 Cross-MFE 딥링크 브리지(`host:request-navigate` / `host:navigate-app`)를 포함합니다.
- **리크루터·파워유저 친화 탐색 (`⌘K` · Simple View · 1-Click 데모 · URL 딥링킹)**: `Cmd/Ctrl+K` Spotlight 커맨드 팔레트 및 전역 창 단축키(`Alt+W`, `Alt+[`/`]`), OS 창 조작 없이 스크롤·인쇄(PDF)로 요약·경력·이력서를 볼 수 있는 일반 웹 모드(`?view=reader`, 모바일 뷰포트 자동 기본 진입), 특정 앱/데모로 바로 진입하는 URL 쿼리(`?app=resume`, `?demo=recovery`), 1-Click Guided Demo를 제공합니다.
- **하네스 · 성능 계측 및 CI 검증 게이트**: raw 컬러·px를 차단하는 커스텀 ESLint 룰(`local/no-raw-colors`, `local/no-raw-px`), `ko`/`en` 타입 미러 i18n, Vitest+MSW 통합 테스트, Playwright E2E 및 `@axe-core/playwright` WCAG 2.1 AA 접근성 게이트(호스트·팔레트·인스펙터·원격 대시보드)가 PR마다 자동 실행되며, `Inspector` 앱의 `Harness & Gates` / `Performance` 탭에서 실시간 가드레일 시뮬레이션과 `Timing-Allow-Origin` 기반 MF 청크·Web Vitals 계측을 직접 확인할 수 있습니다. 자세한 내용은 [e2e/TESTING.md](./e2e/TESTING.md)를 참고하세요.

## Architecture

호스트(Desktop)가 부팅 시 매니페스트를 읽어 원격 앱을 런타임에 등록하고, 각 원격 앱은 독립 프로젝트로 빌드·배포됩니다.

```mermaid
graph TD
    classDef host fill:#e1f5fe,stroke:#01579b,stroke-width:2px
    classDef remote fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    classDef shared fill:#fff9c4,stroke:#f9a825,stroke-width:2px
    classDef manifest fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px

    User["User"] -->|Access| Host

    subgraph Host ["Host App (Rsbuild)"]
        Manifest["remotes.manifest.json"]
        Runtime["MF Runtime<br/>(registerRemotes / loadRemote)"]
        Registry["App Registry (Zustand)"]
        Desktop["Desktop UI"]
        Manifest -->|fetch at boot| Runtime
        Runtime --> Registry
        Desktop -->|Launch| Registry
    end

    subgraph Remotes ["Independent Remotes (Rsbuild)"]
        Net["Network :5003"]
        Comp["Compute :5004"]
    end

    subgraph Shared ["Shared Singletons"]
        ReactLib[React 19]
        GlassLib["@proto/shared/glass"]
    end

    Runtime -.->|mf-manifest.json| Net
    Runtime -.->|mf-manifest.json| Comp
    Host -.-> ReactLib
    Host -.-> GlassLib
    Net -.-> ReactLib
    Comp -.-> ReactLib

    class Manifest manifest
    class Runtime,Registry,Desktop host
    class Net,Comp remote
    class ReactLib,GlassLib shared
```

### 주요 아키텍처 결정

- **런타임 등록 + 싱글톤 fail-fast** ([`src/federation/runtime.ts`](./src/federation/runtime.ts), [`rsbuild.config.ts`](./rsbuild.config.ts)): 원격 주소를 런타임 매니페스트로 주입해 환경별 배포에 대응하고, React/ReactDOM은 싱글톤(`requiredVersion: '^19.0.0'`)으로 강제해 버전 불일치 시 로드 시점에 즉시 실패하도록 구성했습니다.
- **React Compiler 대응 (`useState` 재시도 래퍼)** ([`src/components/organisms/WindowFrame.tsx`](./src/components/organisms/WindowFrame.tsx)): `React.lazy`는 실패한 프로미스를 캐싱하므로 재시도 시 새 래퍼가 필요합니다. `useMemo`는 React Compiler 캐싱과 충돌해 재계산이 생략될 수 있어 `WindowFrame`의 원격 래퍼를 `useState`로 관리합니다.
- **2D 가림 비율 기반 가시성 폴링 게이트** ([`src/utils/windowGeometry.ts`](./src/utils/windowGeometry.ts), [`src/federation/hostBridge.ts`](./src/federation/hostBridge.ts)): 창 최소화·상위 창 85% 이상 가림·백그라운드 탭 상태를 호스트 브리지 이벤트로 발행해 원격 앱 폴링을 자동 제어합니다.
- **원격 격리 경계와 기계적 검증 가드레일** ([`eslint-rules/`](./eslint-rules/), [`src/i18n/locales/en.ts`](./src/i18n/locales/en.ts)): 컨벤션을 문서에만 두지 않고 커스텀 ESLint 룰, i18n 타입 미러, PR 단위 Vitest/Playwright CI 게이트로 강제합니다.

## Getting Started

Rsbuild Module Federation 플러그인은 dev 모드에서 원격 컨테이너를 바로 서빙합니다.

```bash
pnpm install

# Terminal 1: 원격 앱 dev 서버 실행 (:5003 Network, :5004 Compute)
pnpm dev:remotes

# Terminal 2: 호스트 dev 서버 실행 (http://localhost:5173)
pnpm dev
```

### 장애 격리·복구 확인

1. `Inspector` 앱을 열고 `Network` 항목의 **장애 주입(Break)** 버튼을 클릭합니다.
2. `Network` 창만 오류 상태로 격리되고, 다른 창과 데스크톱은 정상 동작합니다.
3. 오류 창의 **다시 시도(Try Again)** 버튼을 누르면 페이지 새로고침 없이 해당 창만 복구됩니다.

원격 앱 추가 절차와 세부 아키텍처는 [packages/REMOTES.md](./packages/REMOTES.md)를 참고하세요.

## Tech Stack

| 영역 | 기술 |
|---|---|
| **Core** | TypeScript, HTML, CSS |
| **Libraries** | React 19, TanStack Query, Zustand, Tailwind CSS |
| **Architecture & Build** | Module Federation 2.x, Rsbuild (Rspack), pnpm Monorepo, React Compiler |
| **Testing & CI/CD** | Vitest, Playwright, MSW, GitHub Actions |
