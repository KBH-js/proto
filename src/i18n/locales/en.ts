import type { ko } from './ko';

/**
 * English resource bundle. Its shape is type-checked against `ko` (the source
 * locale) via `Resources`, so a missing or renamed key is a compile error.
 */
export type Resources = typeof ko;

export const en: Resources = {
  app: {
    about: 'About',
    resume: 'Resume',
    inspector: 'Inspector',
    network: 'Network',
    compute: 'Compute',
  },
  taskbar: {
    startMenu: 'Start Menu',
    apps: 'Apps',
    connect: 'Connect',
    githubDesc: 'View source code',
    linkedinDesc: 'Professional profile',
    email: 'Email',
    emailDesc: 'Get in touch',
    copyEmail: 'Copy email address',
    emailCopied: 'Email address copied to clipboard.',
    copyFailed: 'Failed to copy.',
    toDark: 'Switch to dark mode',
    toLight: 'Switch to light mode',
    switchToLocale: 'Switch to English',
    localeShort: 'EN',
    federationStrip: 'Module Federation · {{count}} remotes',
    openInspector: 'Open Federation Inspector',
    readerMode: 'Simple web view',
  },
  window: {
    close: 'Close window',
    minimize: 'Minimize window',
    maximize: 'Maximize window',
    loading: 'Loading {{title}}...',
    notFound: 'App not found: {{type}}',
    remoteLoaded: "Remote module '{{module}}' loaded in {{ms}}ms.",
    mfeDevTooltip: 'Module Federation (dev: localhost)',
    mfeProdTooltip: 'Module Federation (production deployment)',
  },
  boot: {
    init: 'Initializing KBH-Desktop...',
    subtitle: 'Module Federation Web Desktop',
  },
  error: {
    unavailable: '{{appName}} is currently unavailable',
    body: 'Failed to load the remote app. The error is isolated to this window; check the remote service and try again.',
    details: 'Error details',
    tryAgain: 'Try Again',
    closeWindow: 'Close Window',
    catalogFailed: 'Failed to load the remote manifest; running with local apps only.',
  },
  loading: {
    generic: 'Loading...',
  },
  toast: {
    dismiss: 'Dismiss notification',
  },
  resume: {
    filename: 'Resume.pdf',
    frameTitle: 'Resume PDF',
    openNewTab: 'Open in new tab',
    download: 'Download',
    mobileNotice:
      'Mobile browsers often restrict inline PDF embeds. Use the quick summary below or open the full PDF directly.',
    summaryHeading: 'Career Highlights',
  },
  reader: {
    backToDesktop: 'Switch to Interactive Desktop',
    launchRecovery: 'Launch Fault Recovery Demo',
    launchPolling: 'Launch Polling Gate Demo',
    launchHarness: 'Open Harness Pipeline',
    bannerNote:
      'Single-page reader & print-friendly view for quick review. Switch back to the interactive MFE desktop anytime to try live demos.',
    pillarsTitle: 'Portfolio Architecture Highlights',
    resumeTitle: 'Resume & Contact',
  },
  inspector: {
    title: 'Federation Inspector',
    subtitle: 'Runtime Module Federation state and failure-recovery demo',
    reactSingleton: 'React singleton',
    singletonCaption: 'Single shared instance across all remotes',
    registryStatus: 'Registry status',
    statusLoading: 'Loading',
    statusReady: 'Ready',
    statusDegraded: 'Degraded (local only)',
    noRemotes: 'No remote apps registered.',
    colApp: 'Remote app',
    colLoads: 'Loads',
    dev: 'DEV',
    prod: 'PROD',
    stRegistered: 'Registered',
    stLoading: 'Loading',
    stLoaded: 'Loaded',
    stError: 'Error',
    stChaos: 'Fault injected',
    pollClosed: 'Closed',
    pollActive: '5s poll',
    pollOccluded: 'Paused (occluded)',
    pollMinimized: 'Paused (minimized)',
    pollBackground: 'Paused (background)',
    break: 'Break',
    breakTitle: 'Re-register this remote with an invalid URL and open its window to verify isolation and recovery.',
    healAll: 'Heal all',
    healAllTitle: 'Restore every remote to its healthy manifest entry.',
    openApp: 'Open app',
    chaosToast: "Injected a fault into '{{name}}'. Use Try Again in the open window to recover.",
    healToast: 'Restored all remotes to their healthy URLs.',
    notLoaded: '—',
    savedPolls: 'Polls suppressed',
    savedPollsCaption: '5s polling ticks skipped while hidden',
    demoRecovery: '1-Click fault recovery demo',
    demoPolling: '1-Click polling gate demo',
    demoRecoveryToast: 'Injected a Network fault automatically. Click Try Again in the right window to recover.',
    demoRecoveryMobileToast:
      'Injected a Network fault automatically. Click Try Again to verify per-window recovery.',
    demoPollingToast: 'Stacked Network over Compute. Watch visibility-gated polling pause automatically.',
    tabRemotes: 'Remotes & Chaos',
    tabHarness: 'Harness & Gates',
    harnessTitle: 'Automated Quality-Gate Pipeline',
    harnessSubtitle:
      'Enforces architectural boundaries from authoring-time hooks through post-deploy CORS smoke.',
    harnessStages: {
      hook: {
        title: 'Authoring Hook',
        desc: 'Runs ESLint immediately on every edited file before changes leave the editor.',
      },
      lint: {
        title: 'Custom Token ESLint',
        desc: 'AST rules blocking inline hex/RGB/HSL literals and px arbitrary Tailwind classes.',
      },
      i18n: {
        title: 'i18n Type Mirror',
        desc: 'Resources = typeof ko enforces exact key parity at TypeScript compile time.',
      },
      unit: {
        title: 'Unit + MSW Contract Tests',
        desc: 'Verifies store invariants, visibility geometry, and remote manifest contracts via MSW.',
      },
      e2e: {
        title: 'Playwright E2E',
        desc: 'Boots host + remote dev servers to verify fault isolation, recovery, and polling gates.',
      },
      smoke: {
        title: 'Post-deploy CORS Smoke',
        desc: 'Checks live Vercel deployments for manifest resolution, CORS headers, and shell boot.',
      },
    },
    explainer:
      'Each remote is registered at boot from URLs in the manifest. Fault injection reproduces a broken chunk after redeploy; only the affected window fails and recovers on retry.',
  },
  about: {
    role: 'Frontend Engineer · 5 years',
    sendEmail: 'Send email',
    scopeNote:
      'A standalone implementation of the micro-frontend web shell architecture designed in production, built without proprietary code.',
    openResume: 'View Resume',
    metricsTitle: 'Key Impact Metrics',
    metrics: {
      microApps: 'Micro apps integrated on-prem',
      compilerMemos: 'Manual memos removed via Compiler',
      verifyWait: 'Daily local gate time (p50)',
      orgMembers: 'Org picker virtualized members',
    },
    profileTitle: 'Profile & Experience',
    summary:
      'Frontend engineer focused on module boundaries across multi-app architectures and automated verification pipelines. In parallel AI-assisted workflows, I define system boundaries with ADRs and enforce code quality from lint ratchets and static rule checks through CI gates.',
    experience: {
      aiPlatform: {
        title: 'Autonomous AI Agent Platform (2026.08 - Present · ThakiCloud Korea)',
        role: 'Desktop renderer architecture, LLM proxy & HITL policy path, CI & merge-queue optimization',
        desc: 'Reused the existing web frontend as the desktop renderer for a single UI across web and desktop while isolating the local execution loop. Defined the server LLM proxy, shared server-side policy evaluation for HITL approvals, and a design-to-code intake pipeline. Audited 100+ unwired verification gates into required and Nightly pipelines, optimized the merge queue, and removed redundant local pre-verification to cut daily local gate time (p50) from ~3.5h to 0.5h.',
      },
      cloudPlatform: {
        title: 'Cloud Management Platform (2025.07 - 2026.08 · ThakiCloud Korea)',
        role: 'MFE web shell architecture, React Compiler migration, Vitest & Playwright testing & CI',
        desc: 'Validated feasibility with a 2-week PoC and a self-authored PRD, then integrated 10+ independently deployed micro apps into a single web shell, reaching the first on-premise customer installation in Sep 2026. Authored 160+ Vitest (unit/integration) and Playwright E2E test files, established E2E Page Object Models and a testing playbook, and added tag-based filtering to an internal Swagger MCP server, cutting agent API context by ~95%.',
      },
      tmax: {
        title: 'Shared Core Library (2021.04 - 2024.11 · Tmax ANC)',
        role: 'Room-domain shared UI ownership, 100k+ org picker performance redesign',
        desc: 'Owned room-domain UI components shared across B2B and public-sector projects, and redesigned a 100k+ member org picker with server pagination, in-memory caching, and virtual scrolling.',
      },
    },
    demosTitle: 'Architecture & Live Demos',
    demo: {
      federation: {
        title: 'Runtime manifest injection and independent deploys',
        desc: 'The host declares no remotes at build time. It fetches a manifest at boot and calls registerRemotes() at runtime to accommodate different deployment environments such as on-premise and SaaS.',
      },
      recovery: {
        title: 'Per-window fault isolation and retry recovery',
        desc: 'Load and runtime errors are contained inside each window ErrorBoundary. Injecting a fault in the Inspector and clicking Try Again clears the container cache and recovers only that window.',
      },
      windowing: {
        title: 'Single-store multi-window manager',
        desc: 'Focus order, z-index normalization, minimize/maximize, edge snapping, and localStorage layout restoration live in one Zustand store. Drag this window to a screen edge to test snapping.',
      },
      dashboards: {
        title: 'Visibility-gated polling across windows',
        desc: 'Network and Compute run as independent remotes whose 5-second polling pauses automatically when a window is minimized or covered by another window. They also feature optimistic Compute power actions (Start/Stop with outage rollback), and Cross-MFE deep-links from Compute networks & floating IPs directly into Network.',
      },
      verification: {
        title: 'Authoring-time harnesses and CI verification gates',
        desc: 'Custom ESLint rules blocking raw colors and px literals, a type-mirrored ko/en i18n schema, Vitest/MSW tests, Playwright E2E, and WCAG 2.1 AA axe gates run on every PR. Prose guidelines drift under parallel AI-agent development, so conventions are enforced mechanically. The Inspector Harness tab walks through each stage.',
      },
    },
    act: {
      inspector: 'Open Inspector',
      harness: 'Harness pipeline',
      network: 'Open Network',
      compute: 'Open Compute',
      crossMfe: 'Compute · Cross-MFE',
      windowSource: 'windowStore source',
      lintRules: 'Custom lint rules',
      ci: 'CI runs',
      demoRecovery: '1-Click fault demo',
      demoPolling: '1-Click polling demo',
      simpleView: 'Simple view',
    },
    decisionsTitle: 'Key Architectural Decisions',
    decision: {
      boundary: {
        title: 'Enforced shared singletons with fail-fast',
        desc: 'When independently deployed apps each bundle React or state libraries, instances split and hooks or context break silently. Shared packages are enforced as singletons with requiredVersion aligned to the host, so a version mismatch fails at load time instead of mid-runtime.',
      },
      compiler: {
        title: 'React Compiler migration and lint-error promotion',
        desc: 'While removing ~2,400 manual memoizations across 10+ packages, react-hook-form watch() clashed with compiler caching and froze updates. Switching to useWatch() and promoting the corresponding lint rule to error addressed the issue; the remote retry wrapper here similarly lives in useState rather than useMemo (WindowFrame).',
      },
    },
    stackTitle: 'Tech Stack',
    stackGroup: {
      core: 'Core',
      libraries: 'Libraries',
      architecture: 'Architecture',
      testing: 'Testing & CI',
      ai: 'AI Tools',
    },
  },
  palette: {
    dialogLabel: 'Command palette',
    placeholder: 'Open an app, run a demo, switch theme…',
    empty: 'No matching commands.',
    groupApps: 'Apps',
    groupDemos: 'Live Demos',
    groupPrefs: 'View & Preferences',
    groupContact: 'Contact & Resume',
    downloadResume: 'Download Resume PDF',
    hintNav: 'Navigate',
    hintRun: 'Run',
    hintClose: 'Close',
    hintCloseWin: 'Close window',
    hintCycleWin: 'Cycle windows',
  },
  desktop: {
    shortcutHint: 'Press ⌘K / Ctrl+K to quick launch',
    openAbout: 'Open About',
  },
};
