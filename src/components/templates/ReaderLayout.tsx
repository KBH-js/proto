import {
  Languages,
  Sun,
  Moon,
  Monitor,
  ShieldCheck,
  Activity,
  ExternalLink,
  Download,
  Github,
  Linkedin,
  Mail,
  Copy,
  FlaskConical,
} from 'lucide-react';
import { usePrefsStore } from '../../store/prefsStore';
import { useFederationStore } from '../../store/federationStore';
import { useWindowStore } from '../../store/windowStore';
import { initializeAppRegistry } from '../../registry/appRegistry';
import { useTranslation, type TFunction } from '../../i18n';
import { useCopyEmail } from '../../hooks/useCopyEmail';
import { portfolioConfig } from '../../config/portfolio.config';
import {
  DECISION_ITEMS,
  DEMO_CONTEXT,
  EXPERIENCE_KEYS,
  IMPACT_METRICS,
  STACK_GROUPS,
  type EvidenceContext,
} from '../../config/portfolioData';
import { runFaultRecoveryDemo, runPollingGateDemo } from '../../federation/demoScenarios';

const PILLAR_KEYS = ['federation', 'recovery', 'windowing', 'dashboards', 'verification'] as const;

function clearReaderQueryParam() {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('view')) {
      url.searchParams.delete('view');
      const nextSearch = url.searchParams.toString();
      const nextUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }
  } catch {
    // Ignore History API errors in restricted environments
  }
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 print:text-gray-600 mb-3">
      {children}
    </h2>
  );
}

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

/**
 * Single-page scrollable & print-friendly portfolio layout for recruiters,
 * mobile visitors, and reviewers who prefer a standard web view without OS
 * window chrome. Provides one-click transitions into the interactive Module
 * Federation desktop and its live architecture demos.
 */
export function ReaderLayout() {
  const { t } = useTranslation();
  const theme = usePrefsStore((s) => s.theme);
  const locale = usePrefsStore((s) => s.locale);
  const toggleTheme = usePrefsStore((s) => s.toggleTheme);
  const toggleLocale = usePrefsStore((s) => s.toggleLocale);
  const setViewMode = usePrefsStore((s) => s.setViewMode);
  const copyEmail = useCopyEmail();

  const pdfUrl = portfolioConfig.resume.pdfUrl;

  const handleBackToDesktop = () => {
    clearReaderQueryParam();
    setViewMode('desktop');
  };

  const handleLaunchRecovery = async () => {
    await initializeAppRegistry();
    clearReaderQueryParam();
    setViewMode('desktop');
    runFaultRecoveryDemo();
  };

  const handleLaunchPolling = async () => {
    await initializeAppRegistry();
    clearReaderQueryParam();
    setViewMode('desktop');
    runPollingGateDemo();
  };

  const handleLaunchHarness = () => {
    clearReaderQueryParam();
    useFederationStore.getState().setActiveInspectorTab('harness');
    useWindowStore.getState().openWindow('inspector', 'Inspector');
    setViewMode('desktop');
  };

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div
        data-testid="reader-layout"
        className="min-h-screen h-screen overflow-y-auto print:h-auto print:min-h-0 print:overflow-visible bg-gray-50 dark:bg-neutral-950 print:bg-white text-gray-800 dark:text-gray-100 print:text-gray-900"
      >
        {/* Sticky top navigation bar */}
        <header className="sticky top-0 z-20 print:static border-b border-gray-200 dark:border-white/10 print:border-gray-300 bg-white/90 dark:bg-neutral-900/90 print:bg-white backdrop-blur-md">
          <div className="max-w-4xl mx-auto px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-gray-900 dark:text-white print:text-black">
                  {portfolioConfig.owner.name}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300 border border-emerald-500/20 dark:border-emerald-400/25">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400"
                    aria-hidden="true"
                  />
                  {t('about.hiringStatus')}
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-300 print:text-gray-700 mt-0.5">
                {t('about.role')}
              </p>
              {/* Plain contact line rendered only when printing to PDF */}
              <p className="hidden print:block text-xs text-gray-700 mt-1">
                {portfolioConfig.owner.email} · {portfolioConfig.links.github} ·{' '}
                {portfolioConfig.deployments.host}
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0 print:hidden">
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={locale === 'ko' ? t('taskbar.toEnglish') : t('taskbar.toKorean')}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <Languages className="w-3.5 h-3.5" />
                <span className="uppercase">{locale}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? t('taskbar.toLight') : t('taskbar.toDark')}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleBackToDesktop}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold transition-colors"
              >
                <Monitor className="w-3.5 h-3.5" />
                {t('reader.backToDesktop')}
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-5 py-8 print:py-4 space-y-10 print:space-y-6">
          {/* Reader notice banner + quick live demo launchers */}
          <section className="print:hidden rounded-xl border border-sky-200 dark:border-sky-500/25 bg-sky-50/70 dark:bg-sky-950/30 p-4 space-y-3">
            <p className="text-xs text-gray-700 dark:text-gray-200 leading-relaxed">
              {t('reader.bannerNote')}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleLaunchRecovery()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-gray-200 dark:border-white/15 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('reader.launchRecovery')}
              </button>
              <button
                type="button"
                onClick={() => void handleLaunchPolling()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-gray-200 dark:border-white/15 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors"
              >
                <Activity className="w-3.5 h-3.5" />
                {t('reader.launchPolling')}
              </button>
              <button
                type="button"
                onClick={handleLaunchHarness}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-gray-200 dark:border-white/15 text-xs font-medium text-violet-700 dark:text-violet-300 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                {t('reader.launchHarness')}
              </button>
            </div>
          </section>

          {/* 4-Metric Impact Strip */}
          <section aria-label={t('about.metricsTitle')}>
            <SectionHeading>{t('about.metricsTitle')}</SectionHeading>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {IMPACT_METRICS.map((metric) => (
                <div
                  key={metric.key}
                  className="rounded-xl border border-gray-200 dark:border-white/10 print:border-gray-300 bg-white dark:bg-neutral-900 print:bg-white px-4 py-3.5 flex flex-col justify-between"
                >
                  <span className="text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-gray-900 dark:text-white print:text-black">
                    {metric.value}
                  </span>
                  <span className="text-xs text-gray-600 dark:text-gray-300 print:text-gray-700 mt-1 leading-snug break-keep">
                    {t(`about.metrics.${metric.key}`)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Profile & Experience Summary */}
          <section>
            <SectionHeading>{t('about.profileTitle')}</SectionHeading>
            <p className="text-sm text-gray-700 dark:text-gray-200 print:text-gray-800 leading-relaxed mb-3">
              {t('about.summary')}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 print:text-gray-600 leading-relaxed mb-5">
              {t('about.scopeNote')}
            </p>
            <ul className="space-y-4 border-l-2 border-gray-200 dark:border-white/15 print:border-gray-300 pl-4">
              {EXPERIENCE_KEYS.map((key) => (
                <li key={key} className="break-inside-avoid">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 print:text-black">
                    {t(`about.experience.${key}.title`)}
                  </h3>
                  <p className="text-2xs font-medium text-sky-700 dark:text-sky-300 print:text-gray-700 mt-0.5">
                    {t(`about.experience.${key}.role`)}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-300 print:text-gray-800 mt-1 leading-relaxed">
                    {t(`about.experience.${key}.desc`)}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* Portfolio Architecture Highlights (so Simple View conveys the full engineering scope) */}
          <section>
            <SectionHeading>{t('reader.pillarsTitle')}</SectionHeading>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {PILLAR_KEYS.map((key) => (
                <article
                  key={key}
                  className="break-inside-avoid rounded-xl border border-gray-200 dark:border-white/10 print:border-gray-300 bg-white dark:bg-neutral-900 print:bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 print:text-black">
                      {t(`about.demo.${key}.title`)}
                    </h3>
                    <ContextBadge context={DEMO_CONTEXT[key]} t={t} />
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 print:text-gray-800 mt-1.5 leading-relaxed">
                    {t(`about.demo.${key}.desc`)}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Key Architectural Decisions */}
          <section>
            <SectionHeading>{t('about.decisionsTitle')}</SectionHeading>
            <div className="space-y-3">
              {DECISION_ITEMS.map(({ key, context }) => (
                <article
                  key={key}
                  className="break-inside-avoid rounded-xl border border-gray-200 dark:border-white/10 print:border-gray-300 bg-white dark:bg-neutral-900 print:bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 print:text-black">
                      {t(`about.decision.${key}.title`)}
                    </h3>
                    <ContextBadge context={context} t={t} />
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 print:text-gray-800 mt-1.5 leading-relaxed">
                    {t(`about.decision.${key}.desc`)}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Tech Stack */}
          <section className="break-inside-avoid">
            <SectionHeading>{t('about.stackTitle')}</SectionHeading>
            <div className="rounded-xl border border-gray-200 dark:border-white/10 print:border-gray-300 bg-white dark:bg-neutral-900 print:bg-white p-4 space-y-3">
              {STACK_GROUPS.map((group) => (
                <div
                  key={group.key}
                  className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3"
                >
                  <span className="w-24 flex-shrink-0 text-xs font-semibold text-gray-500 dark:text-gray-400 print:text-gray-700">
                    {t(`about.stackGroup.${group.key}`)}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((name) => (
                      <span
                        key={name}
                        className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200 print:border print:border-gray-300 print:bg-white print:text-gray-800"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Resume & Contact */}
          <section className="pb-6 print:hidden">
            <SectionHeading>{t('reader.resumeTitle')}</SectionHeading>
            <div className="rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-neutral-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t('resume.openNewTab')}
                </a>
                <a
                  href={pdfUrl}
                  download="Byunghoon-Kang-Resume.pdf"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('resume.download')}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={portfolioConfig.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
                >
                  <Github className="w-3.5 h-3.5" />
                  GitHub
                </a>
                <a
                  href={portfolioConfig.links.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
                >
                  <Linkedin className="w-3.5 h-3.5" />
                  LinkedIn
                </a>
                <a
                  href={`mailto:${portfolioConfig.owner.email}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  {t('about.sendEmail')}
                </a>
                <button
                  type="button"
                  onClick={() => copyEmail(portfolioConfig.owner.email)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {t('taskbar.copyEmail')}
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
