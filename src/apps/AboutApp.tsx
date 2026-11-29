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
  Server,
  type LucideIcon,
} from 'lucide-react';
import { LiquidGlass } from '@proto/shared/glass';
import { useWindowStore } from '../store/windowStore';
import { usePrefsStore } from '../store/prefsStore';
import { useFederationStore, type InspectorTab } from '../store/federationStore';
import { runFaultRecoveryDemo, runPollingGateDemo } from '../federation/demoScenarios';
import { useCopyEmail } from '../hooks/useCopyEmail';
import { useTranslation, type TFunction } from '../i18n';
import { portfolioConfig } from '../config/portfolio.config';
import {
  DECISION_ITEMS,
  DEMO_CONTEXT,
  EXPERIENCE_KEYS,
  IMPACT_METRICS,
  STACK_GROUPS,
  type EvidenceContext,
} from '../config/portfolioData';
import { Tooltip } from '../components/atoms/Tooltip';

type DemoAction =
  | { kind: 'inspector'; tab?: InspectorTab; labelKey?: string }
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

const DEMOS: DemoItem[] = [
  {
    key: 'federation',
    icon: Boxes,
    actions: [{ kind: 'inspector', tab: 'remotes' }],
  },
  {
    key: 'recovery',
    icon: ShieldCheck,
    actions: [
      { kind: 'demo', scenario: 'recovery', labelKey: 'about.act.demoRecovery' },
      { kind: 'inspector', tab: 'remotes' },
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
      { kind: 'open', app: 'compute', title: 'Compute', labelKey: 'about.act.compute' },
      { kind: 'open', app: 'network', title: 'Network', labelKey: 'about.act.network' },
    ],
  },
  {
    key: 'verification',
    icon: FlaskConical,
    actions: [
      { kind: 'inspector', tab: 'harness', labelKey: 'about.act.harnessSim' },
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

function ContextBadge({ context, t }: { context: EvidenceContext; t: TFunction }) {
  const tone =
    context === 'ai'
      ? 'bg-violet-500/10 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300 border-violet-500/20 dark:border-violet-400/25'
      : 'bg-sky-500/10 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300 border-sky-500/20 dark:border-sky-400/25';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-3xs font-medium border flex-shrink-0 ${tone}`}
    >
      {t(`about.context.${context}`)}
    </span>
  );
}

function DemoActionButton({ action, t }: { action: DemoAction; t: TFunction }) {
  const openWindow = useWindowStore((s) => s.openWindow);
  const setActiveInspectorTab = useFederationStore((s) => s.setActiveInspectorTab);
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
          onClick={() => {
            setActiveInspectorTab(action.tab ?? 'remotes');
            openWindow('inspector', 'Inspector');
          }}
          className={`${base} text-indigo-700 dark:text-indigo-300`}
        >
          {action.tab === 'harness' ? (
            <ShieldCheck className="w-3.5 h-3.5" />
          ) : (
            <Activity className="w-3.5 h-3.5" />
          )}
          {t(action.labelKey ?? 'about.act.inspector')}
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
  const setActiveInspectorTab = useFederationStore((s) => s.setActiveInspectorTab);
  const setViewMode = usePrefsStore((s) => s.setViewMode);
  const copyEmail = useCopyEmail();

  const contactLinks = [
    { label: 'GitHub', href: portfolioConfig.links.github, icon: Github },
    { label: 'LinkedIn', href: portfolioConfig.links.linkedin, icon: Linkedin },
  ];

  const openHarnessSimulator = () => {
    setActiveInspectorTab('harness');
    openWindow('inspector', 'Inspector');
  };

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

            {/* Clear CTA hierarchy: Primary (Resume), Secondary (Simple View), Compact Contacts */}
            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => openWindow('resume', 'Resume')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                {t('about.openResume')}
              </button>

              <button
                type="button"
                onClick={() => setViewMode('reader')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-white/15 bg-white/70 dark:bg-white/5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {t('about.act.simpleView')}
              </button>

              <div className="flex items-center gap-1 pl-1 border-l border-gray-200 dark:border-white/10">
                {contactLinks.map(({ label, href, icon: Icon }) => (
                  <Tooltip key={label} label={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className="flex items-center justify-center p-1.5 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
                    >
                      <Icon className="w-4 h-4" />
                    </a>
                  </Tooltip>
                ))}

                <Tooltip label={t('about.sendEmail')}>
                  <a
                    href={`mailto:${portfolioConfig.owner.email}`}
                    aria-label={t('about.sendEmail')}
                    className="flex items-center justify-center p-1.5 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                  </a>
                </Tooltip>

                <Tooltip label={t('taskbar.copyEmail')}>
                  <button
                    type="button"
                    onClick={() => copyEmail(portfolioConfig.owner.email)}
                    aria-label={t('taskbar.copyEmail')}
                    className="flex items-center justify-center p-1.5 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </Tooltip>
              </div>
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

          {/* Above-the-Fold 30-Second Live Demo Strip */}
          <section
            aria-label={t('about.quickTourTitle')}
            className="rounded-xl border border-indigo-200/80 dark:border-indigo-500/25 bg-indigo-50/60 dark:bg-indigo-950/25 p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <h2 className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                {t('about.quickTourTitle')}
              </h2>
              <span className="text-2xs text-gray-600 dark:text-gray-300">
                {t('about.quickTourCaption')}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={runFaultRecoveryDemo}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-red-200 dark:border-red-500/30 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/15 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t('about.act.demoRecovery')}
              </button>
              <button
                type="button"
                onClick={runPollingGateDemo}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-indigo-200 dark:border-indigo-500/30 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition-colors"
              >
                <Activity className="w-3.5 h-3.5" />
                {t('about.act.demoPolling')}
              </button>
              <button
                type="button"
                onClick={openHarnessSimulator}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-violet-200 dark:border-violet-500/30 text-xs font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-500/15 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('about.act.harnessSim')}
              </button>
              <button
                type="button"
                onClick={() => openWindow('compute', 'Compute')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-emerald-200 dark:border-emerald-500/30 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 transition-colors"
              >
                <Server className="w-3.5 h-3.5" />
                {t('about.act.crossMfe')}
              </button>
            </div>
          </section>

          {/* Profile & Experience Summary */}
          <section>
            <SectionTitle>{t('about.profileTitle')}</SectionTitle>
            <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed mb-4">
              {t('about.summary')}
            </p>
            <ul className="space-y-3.5 border-l-2 border-gray-200 dark:border-white/15 pl-4">
              {EXPERIENCE_KEYS.map((key) => (
                <li key={key}>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {t(`about.experience.${key}.title`)}
                  </h3>
                  <p className="text-2xs font-medium text-sky-700 dark:text-sky-300 mt-0.5">
                    {t(`about.experience.${key}.role`)}
                  </p>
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
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                            {t(`about.demo.${item.key}.title`)}
                          </h3>
                          <ContextBadge context={DEMO_CONTEXT[item.key]} t={t} />
                        </div>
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
              {DECISION_ITEMS.map(({ key, context }) => (
                <LiquidGlass variant="card" key={key} radius={12} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {t(`about.decision.${key}.title`)}
                    </h3>
                    <ContextBadge context={context} t={t} />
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
