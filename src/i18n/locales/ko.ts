/**
 * Korean resource bundle (the source locale).
 *
 * Keys are dot-addressed (`t('taskbar.apps')`). Values may contain `{{var}}`
 * placeholders interpolated by `t(key, params)`. `en.ts` mirrors this shape
 * exactly (enforced by the shared `Resources` type).
 */
export const ko = {
  app: {
    about: '소개',
    resume: '이력서',
    inspector: '인스펙터',
    network: '네트워크',
    compute: '컴퓨트',
  },
  taskbar: {
    startMenu: '시작 메뉴',
    apps: '앱',
    connect: '연결',
    githubDesc: '소스 코드 보기',
    linkedinDesc: '프로필 보기',
    email: '이메일',
    emailDesc: '연락하기',
    copyEmail: '이메일 주소 복사',
    emailCopied: '이메일 주소가 클립보드에 복사되었습니다.',
    copyFailed: '복사에 실패했습니다.',
    toDark: '다크 모드로 전환',
    toLight: '라이트 모드로 전환',
    // Written in ITS OWN locale and shown while the OTHER locale is active
    // ("한국어로 전환" appears in the English UI), so a reader who can't read
    // the current language can still find their own. See `localeSwitch()`.
    switchToLocale: '한국어로 전환',
    localeShort: 'KO',
    federationStrip: 'Module Federation · remote {{count}}개',
    openInspector: '페더레이션 인스펙터 열기',
    readerMode: '일반 웹 보기',
  },
  window: {
    close: '창 닫기',
    minimize: '창 최소화',
    maximize: '창 최대화',
    loading: '{{title}} 불러오는 중...',
    notFound: '앱을 찾을 수 없음: {{type}}',
    remoteLoaded: "원격 모듈 '{{module}}'을(를) {{ms}}ms 만에 불러왔습니다.",
    mfeDevTooltip: 'Module Federation (개발: localhost)',
    mfeProdTooltip: 'Module Federation (프로덕션 배포본)',
  },
  boot: {
    init: 'KBH-Desktop 초기화 중...',
    subtitle: '모듈 페더레이션 웹 데스크톱',
  },
  error: {
    unavailable: '{{appName}}을(를) 현재 사용할 수 없습니다',
    body: '원격 앱을 불러오지 못했습니다. 이 창에만 격리된 오류이며, 서비스 상태를 확인한 뒤 다시 시도할 수 있습니다.',
    details: '오류 상세',
    tryAgain: '다시 시도',
    closeWindow: '창 닫기',
    catalogFailed: '원격 앱 매니페스트를 불러오지 못해 로컬 앱만 활성화했습니다.',
  },
  loading: {
    generic: '불러오는 중...',
  },
  toast: {
    dismiss: '알림 닫기',
  },
  resume: {
    filename: 'Resume.pdf',
    frameTitle: '이력서 PDF',
    openNewTab: '새 탭에서 열기',
    download: '다운로드',
    mobileNotice:
      '모바일 브라우저에서는 PDF 임베드가 제한될 수 있어 핵심 요약과 직접 열기 버튼을 제공합니다.',
    summaryHeading: '핵심 경력 요약',
  },
  reader: {
    backToDesktop: '인터랙티브 데스크톱으로 전환',
    launchRecovery: '장애 격리·복구 데모 실행',
    launchPolling: '폴링 게이트 데모 실행',
    launchHarness: '하네스 파이프라인 열기',
    bannerNote:
      '빠른 검토와 인쇄(PDF)에 맞춘 단일 페이지 뷰입니다. 언제든 인터랙티브 MFE 데스크톱으로 전환해 라이브 데모를 체험할 수 있습니다.',
    pillarsTitle: '포트폴리오 핵심 아키텍처 구현',
    resumeTitle: '이력서 및 연락처',
  },
  inspector: {
    title: '페더레이션 인스펙터',
    subtitle: '런타임 Module Federation 상태 및 장애 복구 시연',
    reactSingleton: 'React 싱글톤',
    singletonCaption: '단일 인스턴스로 모든 원격 앱이 공유',
    registryStatus: '레지스트리 상태',
    statusLoading: '로딩 중',
    statusReady: '정상',
    statusDegraded: '일부 제한 (로컬 전용)',
    noRemotes: '등록된 원격 앱이 없습니다.',
    colApp: '원격 앱',
    colLoads: '로드 횟수',
    dev: 'DEV',
    prod: 'PROD',
    stRegistered: '등록됨',
    stLoading: '로딩 중',
    stLoaded: '로드됨',
    stError: '오류',
    stChaos: '장애 주입됨',
    pollClosed: '창 닫힘',
    pollActive: '5초 폴링',
    pollOccluded: '일시정지 (가려짐)',
    pollMinimized: '일시정지 (최소화)',
    pollBackground: '일시정지 (백그라운드)',
    break: '장애 주입',
    breakTitle: '이 원격 앱을 잘못된 URL로 재등록하고 창을 열어 오류 격리와 복구를 확인합니다.',
    healAll: '전체 복구',
    healAllTitle: '모든 원격 앱을 정상 매니페스트 URL로 복원합니다.',
    openApp: '앱 열기',
    chaosToast: "'{{name}}' 원격 앱에 장애를 주입했습니다. 열린 창의 '다시 시도'로 복구하세요.",
    healToast: '모든 원격 앱을 정상 URL로 복원했습니다.',
    notLoaded: '—',
    savedPolls: '게이트 차단 요청',
    savedPollsCaption: '가시성 게이트로 절약된 5초 폴링 틱',
    demoRecovery: '장애 복구 1-Click 시연',
    demoPolling: '폴링 게이트 1-Click 시연',
    demoRecoveryToast: '네트워크 앱에 장애를 자동 주입했습니다. 우측 창의 다시 시도로 복구해 보세요.',
    demoRecoveryMobileToast:
      '네트워크 앱에 장애를 자동 주입했습니다. 화면의 다시 시도로 창 단위 복구를 확인하세요.',
    demoPollingToast: '컴퓨트 위에 네트워크 창을 겹쳐 배치했습니다. 가시성 폴링 일시정지를 확인하세요.',
    tabRemotes: '원격 앱 & 장애 시연',
    tabHarness: '하네스 & 게이트',
    harnessTitle: '기계적 품질 통제 파이프라인',
    harnessSubtitle:
      'AI 에이전트 병렬 개발 환경에서 작성 시점부터 배포 스모크까지 규약을 강제합니다.',
    harnessStages: {
      hook: {
        title: '작성 시점 Hook',
        desc: '파일 수정 직후 변경된 파일에 즉시 ESLint를 실행해 위반을 조기 차단합니다.',
      },
      lint: {
        title: '커스텀 토큰 ESLint',
        desc: 'raw 컬러(hex·RGB·HSL)와 Tailwind arbitrary px 사용을 AST 단계에서 error로 차단합니다.',
      },
      i18n: {
        title: 'i18n 타입 미러',
        desc: 'Resources = typeof ko 타입 미러로 한쪽 로케일 키 누락 시 빌드를 실패시킵니다.',
      },
      unit: {
        title: 'Unit + MSW 계약 테스트',
        desc: '스토어 불변식, 창 가시성 기하학, 원격 매니페스트 계약을 Vitest + MSW로 검증합니다.',
      },
      e2e: {
        title: 'Playwright E2E',
        desc: '호스트와 원격 dev 서버를 함께 띄워 장애 격리·복구·폴링 게이트를 실제 브라우저에서 검증합니다.',
      },
      smoke: {
        title: '배포 후 CORS 스모크',
        desc: 'Vercel 배포 완료 후 실제 URL의 매니페스트 해석, 원격 CORS 헤더, 부팅을 자동 검증합니다.',
      },
    },
    explainer:
      '각 원격 앱은 부팅 시 매니페스트에서 읽어 온 URL로 등록됩니다. 장애 주입은 재배포 직후 구버전 청크가 깨진 상황을 재현하며, 실패한 창만 격리되어 다시 시도로 복구됩니다.',
  },
  about: {
    role: 'Frontend Engineer · 5년 차',
    sendEmail: '이메일 보내기',
    scopeNote:
      '실무에서 설계한 마이크로 프론트엔드 웹 셸 아키텍처를 원본 코드 반출 없이 새로 구현한 포트폴리오입니다.',
    openResume: '이력서 보기',
    quickTourTitle: '30초 핵심 라이브 체험',
    quickTourCaption: '스크롤 없이 아래 버튼으로 핵심 아키텍처를 바로 검증할 수 있습니다.',
    metricsTitle: '주요 성과 지표',
    metrics: {
      microApps: '마이크로 앱 온프레미스 통합',
      compilerMemos: 'React Compiler 수동 메모 제거',
      verifyWait: '일평균 로컬 검증 대기 (p50)',
      orgMembers: '조직도 가상 스크롤·페이지네이션',
    },
    context: {
      cloud: '실무 연결 · 클라우드 플랫폼',
      ai: '실무 연결 · AI 에이전트 플랫폼',
    },
    profileTitle: '소개 및 경력 요약',
    summary:
      '다중 앱이 결합된 프론트엔드의 모듈 경계 설계와 검증 파이프라인 자동화에 강점이 있습니다. AI 에이전트를 활용한 병렬 개발 환경에서 코드와 타입으로 모듈 경계를 정의하고, 작업 시점의 하네스(Hook/Lint)부터 CI 게이트까지 자동화해 프로덕션 품질을 통제합니다.',
    experience: {
      aiPlatform: {
        title: '자율형 AI 에이전트 플랫폼 (2026.08 ~ 현재 · 다키클라우드 코리아)',
        role: '역할 · 데스크톱 렌더러 전환, LLM 프록시·HITL 승인 경로, CI·하네스 파이프라인 주도',
        desc: '기존 웹 프론트엔드를 데스크톱 렌더러로 재사용하고 로컬 실행 루프를 분리했습니다. 서버 LLM 프록시·HITL 승인 경로, 디자인-코드 반입 파이프라인을 구축했고, CI·머지 큐 최적화로 일평균 로컬 검증 대기 시간(p50)을 3.5시간에서 0.5시간으로 줄였습니다.',
      },
      cloudPlatform: {
        title: '클라우드 관리 플랫폼 (2025.07 ~ 2026.08 · 다키클라우드 코리아)',
        role: '역할 · MFE 웹 셸 아키텍처 설계, React Compiler 점진 전환, Vitest·Playwright 테스트 인프라 구축',
        desc: '10개 이상의 독립 마이크로 앱을 단일 웹 셸에 런타임 통합해 2026년 9월 첫 고객사 온프레미스 설치로 이어졌습니다. React Compiler 점진 도입(2,400여 곳 메모이제이션 제거), 166개 통합 테스트와 Playwright E2E 인프라를 구축했습니다.',
      },
      tmax: {
        title: '전사 공통 라이브러리 (2021.04 ~ 2024.11 · 티맥스 ANC)',
        role: '역할 · 룸 도메인 공통 UI 오너십, 10만+ 구성원 조직도 선택기 성능 개선',
        desc: '다수 B2B·공공 사업이 공유하는 코어 패키지의 룸 도메인 UI 컴포넌트를 담당했고, 10만+ 구성원 조직도 선택기를 서버 페이지네이션, 인메모리 캐싱, 가상 스크롤 구조로 개선했습니다.',
      },
    },
    demosTitle: '주요 아키텍처와 라이브 데모',
    demosCaption: '이 웹 데스크톱 안에서 동작하는 구현 항목입니다. 버튼으로 바로 확인할 수 있습니다.',
    demo: {
      federation: {
        title: '런타임 동적 매니페스트 등록 및 독립 배포',
        desc: '호스트는 빌드 시점에 원격 앱 주소를 고정하지 않습니다. 부팅 시 매니페스트를 받아 registerRemotes()로 등록해 온프레미스·SaaS 등 배포 환경별 주소 차이에 대응합니다.',
      },
      recovery: {
        title: '창 단위 장애 격리 및 재시도 복구',
        desc: '원격 앱 로드나 런타임 오류를 창별 ErrorBoundary에 격리합니다. 인스펙터에서 장애를 주입한 뒤 실패한 창의 다시 시도를 누르면 컨테이너 캐시를 초기화해 해당 창만 복구합니다.',
      },
      windowing: {
        title: '단일 스토어 기반 다중 창 관리',
        desc: '창 포커스, z-index 정규화, 최소화/최대화, 화면 가장자리 스냅, localStorage 배치 복원을 Zustand 단일 스토어로 일원화했습니다. 이 창을 화면 가장자리로 드래그해 확인할 수 있습니다.',
      },
      dashboards: {
        title: '클라우드 대시보드 · 5초 폴링 게이트 · Cross-MFE 딥링크',
        desc: '네트워크·컴퓨트 대시보드가 독립 원격 앱으로 실행됩니다. 창 가림·최소화 시 5초 폴링을 자동 중지하며, 컴퓨트 인스턴스 전원 제어(낙관적 업데이트·장애 시 롤백)와 Floating IP/네트워크 클릭 시 네트워크 앱으로 직행하는 Cross-MFE 딥링크를 제공합니다.',
      },
      verification: {
        title: '작업 시점 하네스 및 CI 검증 게이트',
        desc: 'raw 컬러·px를 차단하는 커스텀 ESLint 룰, ko/en 타입 미러 i18n, Vitest/MSW 통합 테스트, Playwright E2E 및 WCAG 2.1 AA 접근성 게이트가 PR마다 자동 검증됩니다. 인스펙터의 하네스 탭에서 단계별 구성을 확인할 수 있습니다.',
      },
    },
    act: {
      inspector: '인스펙터 열기',
      harness: '하네스 파이프라인',
      network: '네트워크 열기',
      compute: '컴퓨트 열기',
      crossMfe: '컴퓨트 · Cross-MFE 탐색',
      windowSource: 'windowStore 소스',
      lintRules: '커스텀 Lint 룰',
      ci: 'CI 실행 내역',
      theme: '테마 전환',
      demoRecovery: '1-Click 장애 복구 시연',
      demoPolling: '1-Click 폴링 게이트 시연',
      simpleView: '일반 웹 모드',
    },
    decisionsTitle: '주요 아키텍처 결정',
    decision: {
      boundary: {
        title: '런타임 매니페스트 주입과 싱글톤 fail-fast 경계',
        desc: '빌드 타임이 아닌 런타임에 원격 주소를 주입해 호스트 재빌드 없이 환경별 배포에 대응합니다. 동시에 React 등 공통 패키지를 싱글톤으로 강제하고 버전 불일치 시 로드 시점에 즉시 실패하도록 설계했습니다.',
      },
      compiler: {
        title: 'React Compiler 도입과 lint error 승격',
        desc: '10+ 패키지에서 2,400여 곳의 수동 메모이제이션을 제거하던 중 react-hook-form의 watch()가 컴파일러 캐싱과 충돌하는 회귀를 발견했습니다. useWatch()로 전환하고 lint error로 승격해 재발을 막았으며, 이 레포의 재시도 래퍼도 같은 이유로 useMemo 대신 useState로 관리합니다.',
      },
      harness: {
        title: '문서가 아닌 하네스와 CI 게이트로 품질 통제',
        desc: 'AI 에이전트가 병렬로 코드를 생성하는 환경에서는 구두 규칙이나 문서만으로 일관성을 유지하기 어렵습니다. 작업 시점의 Hook·Lint 하네스와 타입 미러, PR 단위 E2E 게이트로 규약을 기계적으로 검증합니다.',
      },
    },
    stackTitle: '기술 스택',
    stackGroup: {
      core: 'Core',
      libraries: 'Libraries',
      architecture: 'Architecture',
      testing: 'Testing & CI',
      ai: 'AI Tools',
    },
  },
  palette: {
    dialogLabel: '명령 팔레트',
    placeholder: '앱 열기, 데모 실행, 테마 전환…',
    empty: '일치하는 명령이 없습니다.',
    groupApps: '앱',
    groupDemos: '라이브 데모',
    groupPrefs: '보기 및 설정',
    groupContact: '연락 및 이력서',
    downloadResume: '이력서 PDF 다운로드',
    hintNav: '이동',
    hintRun: '실행',
    hintClose: '닫기',
    hintCloseWin: '창 닫기',
    hintCycleWin: '창 전환',
  },
  desktop: {
    shortcutHint: '⌘K / Ctrl+K 로 빠른 실행',
    openAbout: '소개 창 열기',
  },
};
