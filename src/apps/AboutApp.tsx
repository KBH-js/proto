import {
  Boxes,
  ShieldCheck,
  Languages,
  Activity,
  Github,
  Linkedin,
  Mail,
  Copy,
  Sun,
  Moon,
  ArrowUpRight,
  AppWindow,
  Cloud,
  FlaskConical,
  FileText,
  Play,
  BookOpen,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { LiquidGlass } from '@proto/shared/glass';
import { useWindowStore } from '../store/windowStore';
import { usePrefsStore } from '../store/prefsStore';
import { runFaultRecoveryDemo, runPollingGateDemo } from '../federation/demoScenarios';
import { useCopyEmail } from '../hooks/useCopyEmail';
import { useTranslation, type TFunction } from '../i18n';
import { portfolioConfig } from '../config/portfolio.config';
import { Tooltip } from '../components/atoms/Tooltip';

type DemoAction =
  | { kind: 'inspector' }
  | { kind: 'theme' }
  | { kind: 'locale' }
  | { kind: 'demo'; scenario: 'recovery' | 'polling'; labelKey: string }
  | { kind: 'open'; app: string; title: string; labelKey: string }
  | { kind: 'link'; href: string; labelKey: string };

interface DemoItem {
  key: 'federation' | 'recovery' | 'windowing' | 'dashboards' | 'verification';
  icon: LucideIcon;
  actions: DemoAction[];
}

const EXPERIENCE_KEYS = ['aiPlatform', 'cloudPlatform', 'tmax'] as const;

const IMPACT_METRICS = [
  { key: 'microApps', value: '10+' },
  { key: 'compilerMemos', value: '2,400+' },
  { key: 'verifyWait', value: '3.5h → 0.5h' },
  { key: 'orgMembers', value: '100k+' },
] as const;

const DEMOS: DemoItem[] = [
  {
    key: 'federation',
    icon: Boxes,
    actions: [{ kind: 'inspector' }],
  },
  {
    key: 'recovery',
    icon: ShieldCheck,
    actions: [
      { kind: 'demo', scenario: 'recovery', labelKey: 'about.act.demoRecovery' },
      { kind: 'inspector' },
    ],
  },
  {
    key: 'windowing',
    icon: AppWindow,
    actions: [
      {
        kind: 'link',
        href: `${portfolioConfig.repo}/blob/main/src/store/windowStore.ts`,
        labelKey: 'about.act.windowSource',
      },
    ],
  },
  {
    key: 'dashboards',
    icon: Cloud,
    actions: [
      { kind: 'demo', scenario: 'polling', labelKey: 'about.act.demoPolling' },
      { kind: 'open', app: 'network', title: 'Network', labelKey: 'about.act.network' },
      { kind: 'open', app: 'compute', title: 'Compute', labelKey: 'about.act.compute' },
      {
        kind: 'link',
        href: `${portfolioConfig.repo}/blob/main/docs/adr/003-visibility-gated-polling.md`,
        labelKey: 'about.act.adr',
      },
    ],
  },
  {
    key: 'verification',
    icon: FlaskConical,
    actions: [
      { kind: 'link', href: `${portfolioConfig.repo}/actions`, labelKey: 'about.act.ci' },
      {
        kind: 'link',
        href: `${portfolioConfig.repo}/tree/main/eslint-rules`,
        labelKey: 'about.act.lintRules',
      },
      { kind: 'locale' },
      { kind: 'theme' },
    ],
  },
];

const DECISIONS = [
  { key: 'boundary', adrPath: 'docs/adr/001-runtime-manifest-federation.md' },
  { key: 'compiler', adrPath: 'docs/adr/002-react-compiler-retry-wrapper.md' },
  { key: 'harness', adrPath: 'docs/adr/004-remote-isolation-vs-shared-boundary.md' },
] as const;

const STACK_GROUPS: {
  key: 'core' | 'libraries' | 'architecture' | 'testing' | 'ai';
  items: string[];
}[] = [
  { key: 'core', items: ['TypeScript', 'HTML', 'CSS'] },
  { key: 'libraries', items: ['React 19', 'TanStack Query', 'Zustand', 'Tailwind CSS'] },
  { key: 'architecture', items: ['Module Federation', 'Rspack', 'pnpm Monorepo'] },
  { key: 'testing', items: ['Vitest', 'Playwright', 'MSW', 'GitHub Actions'] },
  { key: 'ai', items: ['Claude Code', 'Cursor', 'MCP'] },
];

function DemoActionButton({ action, t }: { action: DemoAction; t: TFunction }) {
  const openWindow = useWindowStore((s) => s.openWindow);
  const toggleTheme = usePrefsStore((s) => s.toggleTheme);
  const toggleLocale = usePrefsStore((s) => s.toggleLocale);

  const base =
    'lg-text inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium hover:brightness-110 transition-[filter]';

  switch (action.kind) {
    case 'inspector':
      return (
        <LiquidGlass
          variant="button"
          as="button"
          onClick={() => openWindow('inspector', 'Inspector')}
          className={`${base} text-indigo-700 dark:text-indigo-300`}
        >
          <Activity className="w-3.5 h-3.5" />
          {t('about.act.inspector')}
        </LiquidGlass>
      );
    case 'theme':
      return (
        <LiquidGlass
          variant="button"
          as="button"
          onClick={toggleTheme}
          className={`${base} text-gray-700 dark:text-gray-200`}
        >
          <Sun className="w-3.5 h-3.5 dark:hidden" />
          <Moon className="w-3.5 h-3.5 hidden dark:inline" />
          {t('about.act.theme')}
        </LiquidGlass>
      );
    case 'locale':
      return (
        <LiquidGlass
          variant="button"
          as="button"
          onClick={toggleLocale}
          className={`${base} text-sky-700 dark:text-sky-300`}
        >
          <Languages className="w-3.5 h-3.5" />
          {t('about.act.locale')}
        </LiquidGlass>
      );
    case 'demo':
      return (
        <LiquidGlass
          variant="button"
          as="button"
          onClick={() =>
            action.scenario === 'recovery' ? runFaultRecoveryDemo() : runPollingGateDemo()
          }
          className={`${base} text-amber-700 dark:text-amber-300`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {t(action.labelKey)}
        </LiquidGlass>
      );
    case 'open':
      return (
        <LiquidGlass
          variant="button"
          as="button"
          onClick={() => openWindow(action.app, action.title)}
          className={`${base} text-emerald-700 dark:text-emerald-300`}
        >
          <Play className="w-3 h-3" />
          {t(action.labelKey)}
        </LiquidGlass>
      );
    case 'link':
      return (
        <LiquidGlass
          variant="button"
          as="a"
          href={action.href}
          target="_blank"
          rel="noopener noreferrer"
          className={`${base} text-gray-700 dark:text-gray-200`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          {t(action.labelKey)}
        </LiquidGlass>
      );
  }
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
      {children}
    </h2>
  );
}

export function AboutApp() {
  const { t } = useTranslation();
  const openWindow = useWindowStore((s) => s.openWindow);
  const setViewMode = usePrefsStore((s) => s.setViewMode);
  const copyEmail = useCopyEmail();

  const contactLinks = [
    { label: 'GitHub', href: portfolioConfig.links.github, icon: Github },
    { label: 'LinkedIn', href: portfolioConfig.links.linkedin, icon: Linkedin },
  ];

  return (
    <div className="flex flex-col h-full bg-white/80 dark:bg-neutral-900/75 text-gray-800 dark:text-gray-100 overflow-auto">
      {/* Header */}
      <header className="px-6 py-5 border-b border-gray-200/80 dark:border-white/10 bg-white/70 dark:bg-neutral-900/60">
        <div className="max-w-3xl mx-auto">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
                  {portfolioConfig.owner.name}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300 border border-emerald-500/20 dark:border-emerald-400/25">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400"
                    aria-hidden="true"
                  />
                  {t('about.hiringStatus')}
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">{t('about.role')}</p>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <LiquidGlass
                variant="button"
                as="button"
                onClick={() => setViewMode('reader')}
                radius={10}
                className="lg-text flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:brightness-110 transition-[filter]"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {t('about.act.simpleView')}
              </LiquidGlass>

              <LiquidGlass
                variant="button"
                as="button"
                onClick={() => openWindow('resume', 'Resume')}
                radius={10}
                className="lg-text flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:brightness-110 transition-[filter]"
              >
                <FileText className="w-3.5 h-3.5" />
                {t('about.openResume')}
              </LiquidGlass>

              {contactLinks.map(({ label, href, icon: Icon }) => (
                <Tooltip key={label} label={label}>
                  <LiquidGlass
                    variant="button"
                    as="a"
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    radius={10}
                    className="lg-text flex items-center p-1.5 text-gray-700 dark:text-gray-200 hover:brightness-110 transition-[filter]"
                    aria-label={label}
                  >
                    <Icon className="w-4 h-4" />
                  </LiquidGlass>
                </Tooltip>
              ))}

              <Tooltip label={t('about.sendEmail')}>
                <LiquidGlass
                  variant="button"
                  as="a"
                  href={`mailto:${portfolioConfig.owner.email}`}
                  radius={10}
                  className="lg-text flex items-center p-1.5 text-gray-700 dark:text-gray-200 hover:brightness-110 transition-[filter]"
                  aria-label={t('about.sendEmail')}
                >
                  <Mail className="w-4 h-4" />
                </LiquidGlass>
              </Tooltip>

              <Tooltip label={t('taskbar.copyEmail')}>
                <LiquidGlass
                  variant="button"
                  as="button"
                  onClick={() => copyEmail(portfolioConfig.owner.email)}
                  radius={10}
                  className="lg-text flex items-center p-1.5 text-gray-700 dark:text-gray-200 hover:brightness-110 transition-[filter]"
                  aria-label={t('taskbar.copyEmail')}
                >
                  <Copy className="w-4 h-4" />
                </LiquidGlass>
              </Tooltip>
            </div>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 mt-3 leading-relaxed">
            {t('about.scopeNote')}
          </p>
        </div>
      </header>

      <div className="flex-1 px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-8">
          {/* Quantified Impact Strip */}
          <section aria-label={t('about.metricsTitle')}>
            <div className="grid grid-cols-2 @xl:grid-cols-4 gap-2.5">
              {IMPACT_METRICS.map((metric) => (
                <LiquidGlass
                  key={metric.key}
                  variant="card"
                  radius={12}
                  className="px-3.5 py-3 flex flex-col justify-between"
                >
                  <span className="text-base @2xl:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-gray-900 dark:text-white">
                    {metric.value}
                  </span>
                  <span className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-snug break-keep">
                    {t(`about.metrics.${metric.key}`)}
                  </span>
                </LiquidGlass>
              ))}
            </div>
          </section>

          {/* Profile & Experience Summary */}
          <section>
            <SectionTitle>{t('about.profileTitle')}</SectionTitle>
            <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed mb-4">
              {t('about.summary')}
            </p>
            <ul className="space-y-3 border-l-2 border-gray-200 dark:border-white/15 pl-4">
              {EXPERIENCE_KEYS.map((key) => (
                <li key={key}>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {t(`about.experience.${key}.title`)}
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                    {t(`about.experience.${key}.desc`)}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* Architecture & Live Demos */}
          <section>
            <SectionTitle>{t('about.demosTitle')}</SectionTitle>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 -mt-1.5">
              {t('about.demosCaption')}
            </p>
            <ul className="space-y-2.5">
              {DEMOS.map((item) => {
                const Icon = item.icon;
                return (
                  <LiquidGlass
                    variant="card"
                    as="li"
                    key={item.key}
                    radius={12}
                    className="p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-white/10 border border-gray-200/70 dark:border-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                          {t(`about.demo.${item.key}.title`)}
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-gray-300 mt-1.5 leading-relaxed">
                          {t(`about.demo.${item.key}.desc`)}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {item.actions.map((action, i) => (
                            <DemoActionButton key={`${action.kind}-${i}`} action={action} t={t} />
                          ))}
                        </div>
                      </div>
                    </div>
                  </LiquidGlass>
                );
              })}
            </ul>
          </section>

          {/* Key Architectural Decisions */}
          <section>
            <SectionTitle>{t('about.decisionsTitle')}</SectionTitle>
            <div className="space-y-2.5">
              {DECISIONS.map(({ key, adrPath }) => (
                <LiquidGlass variant="card" key={key} radius={12} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {t(`about.decision.${key}.title`)}
                    </h3>
                    <a
                      href={`${portfolioConfig.repo}/blob/main/${adrPath}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-300 hover:underline flex-shrink-0"
                    >
                      {t('about.act.adr')}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 mt-1.5 leading-relaxed">
                    {t(`about.decision.${key}.desc`)}
                  </p>
                </LiquidGlass>
              ))}
            </div>
          </section>

          {/* Tech Stack */}
          <section className="pb-2">
            <SectionTitle>{t('about.stackTitle')}</SectionTitle>
            <div className="space-y-2.5">
              {STACK_GROUPS.map((group) => (
                <div key={group.key} className="flex flex-col @md:flex-row @md:items-baseline gap-1.5 @md:gap-3">
                  <span className="w-24 flex-shrink-0 text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {t(`about.stackGroup.${group.key}`)}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((name) => (
                      <span
                        key={name}
                        className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
