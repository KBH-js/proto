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
    toEnglish: 'Switch to English',
    toKorean: 'Switch to Korean',
    federationStrip: 'Module Federation · {{count}} remotes',
    openInspector: 'Open Federation Inspector',
    readerMode: 'Simple web view',
    desktopMode: 'Desktop view',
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
    bannerNote:
      'Single-page reader view for quick review. Switch back to the interactive MFE desktop anytime to try live demos.',
    resumeTitle: 'Resume',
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
    demoPollingToast: 'Stacked Network over Compute. Watch visibility-gated polling pause automatically.',
    explainer:
      'Each remote is registered at boot from URLs in the manifest. Fault injection reproduces a broken chunk after redeploy; only the affected window fails and recovers on retry.',
  },
  about: {
    role: 'Frontend Engineer · 5 years',
    hiringStatus: 'Open to Senior FE · Platform Architecture Roles',
    sendEmail: 'Send email',
    scopeNote:
      'A standalone implementation of the micro-frontend web shell architecture designed in production, built without proprietary code.',
    openResume: 'View Resume',
    metricsTitle: 'Key Impact Metrics',
    metrics: {
      microApps: 'Micro apps integrated on-prem',
      compilerMemos: 'Manual memos removed via Compiler',
      verifyWait: 'Daily local verify wait (p50)',
      orgMembers: 'Org picker virtualized members',
    },
    profileTitle: 'Profile & Experience',
    summary:
      'Frontend engineer focused on module boundaries across multi-app architectures and automated verification pipelines. In parallel AI-agent workflows, I define boundaries with ADRs and enforce production quality from authoring-time harnesses (hooks and lint rules) through CI gates.',
    experience: {
      aiPlatform: {
        title: 'Autonomous AI Agent Platform (2026.08 - Present · DarkiCloud Korea)',
        desc: 'Reused the web frontend as a desktop renderer separated from the local execution loop. Designed the server LLM proxy and unified HITL approval path, built a design-to-code intake pipeline, and cut daily median local verification wait time (p50) from 3.5h to 0.5h via CI and merge-queue optimization.',
      },
      cloudPlatform: {
        title: 'Cloud Management Platform (2025.07 - 2026.08 · DarkiCloud Korea)',
        desc: 'Integrated 10+ independently deployed micro apps into a single web shell, reaching the first on-premise customer installation in Sep 2026. Migrated to React Compiler (removing ~2,400 manual memoizations) and built 166 integration tests plus Playwright E2E infrastructure.',
      },
      tmax: {
        title: 'Shared Core Library (2021.04 - 2024.11 · Tmax ANC)',
        desc: 'Owned room-domain UI components shared across B2B and public-sector projects, and redesigned a 100k+ member org picker with server pagination, in-memory caching, and virtual scrolling.',
      },
    },
    demosTitle: 'Architecture & Live Demos',
    demosCaption: 'Working features inside this web desktop. Launch each demo directly from the actions below.',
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
        title: 'Cloud resource dashboards with 5s visibility-gated polling',
        desc: 'Network and Compute dashboards run as independent remotes with a shared 5-second polling gate across all status queries. Polling pauses automatically when a window is minimized or covered by another window, and resumes when visible.',
      },
      verification: {
        title: 'Authoring-time harnesses and CI verification gates',
        desc: 'Custom ESLint rules blocking raw colors and px literals, a type-mirrored ko/en i18n schema, Vitest/MSW tests, and Playwright E2E run on every PR in GitHub Actions.',
      },
    },
    act: {
      inspector: 'Open Inspector',
      network: 'Open Network',
      compute: 'Open Compute',
      windowSource: 'windowStore source',
      lintRules: 'Custom lint rules',
      ci: 'CI runs',
      theme: 'Toggle theme',
      locale: 'Toggle language',
      demoRecovery: '1-Click fault demo',
      demoPolling: '1-Click polling demo',
      adr: 'Read ADR',
      simpleView: 'Simple view',
    },
    decisionsTitle: 'Key Architectural Decisions',
    decision: {
      boundary: {
        title: 'Runtime registration with singleton fail-fast boundaries',
        desc: 'Injecting remote URLs at runtime removes host rebuilds when targets differ across on-premise and SaaS environments. Shared packages such as React are enforced as singletons that fail fast on version mismatch.',
      },
      compiler: {
        title: 'React Compiler migration and lint-error promotion',
        desc: 'While removing ~2,400 manual memoizations across 10+ packages, react-hook-form watch() clashed with compiler caching and froze updates. Switching to useWatch() and promoting the rule to a lint error prevented regressions; the remote retry wrapper here similarly lives in useState rather than useMemo (WindowFrame).',
      },
      harness: {
        title: 'Quality control through harnesses and CI gates',
        desc: 'In parallel AI-assisted development, prose guidelines alone drift quickly. Authoring-time hooks, custom lint rules, strict type mirrors, and PR E2E gates enforce conventions mechanically.',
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
};
