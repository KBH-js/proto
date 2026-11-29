import { useEffect, useState } from 'react';
import { ExternalLink, Download, FileText } from 'lucide-react';
import { portfolioConfig } from '../config/portfolio.config';
import { useTranslation } from '../i18n';
import { isSmallScreen, isTouchDevice } from '../utils/device';

const EXPERIENCE_KEYS = ['aiPlatform', 'cloudPlatform', 'tmax'] as const;

const shouldUseMobileFallback = () => isSmallScreen() || isTouchDevice();

/**
 * Resume App - In-shell PDF viewer with mobile fallback
 *
 * On desktop viewports, renders the resume PDF (served from public/) via the
 * browser's native PDF viewer in an iframe. On small or touch screens (where
 * inline PDF iframes are often restricted, e.g. iOS Safari), renders primary
 * open/download CTAs alongside structured career highlights.
 */
export function ResumeApp() {
  const pdfUrl = portfolioConfig.resume.pdfUrl;
  const { t } = useTranslation();
  const [mobileFallback, setMobileFallback] = useState(shouldUseMobileFallback);

  useEffect(() => {
    const update = () => setMobileFallback(shouldUseMobileFallback());
    window.addEventListener('resize', update);
    const mq = window.matchMedia?.('(pointer: coarse)');
    mq?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mq?.removeEventListener?.('change', update);
    };
  }, []);

  if (mobileFallback) {
    return (
      <div className="flex flex-col h-full overflow-y-auto bg-gray-50 dark:bg-neutral-900 text-gray-800 dark:text-gray-100">
        <div className="p-5 space-y-6 max-w-2xl mx-auto w-full">
          {/* Mobile PDF notice + primary CTAs */}
          <section className="rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-neutral-800/80 p-4 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 flex items-center justify-center flex-shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  {t('resume.filename')}
                </h2>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                  {t('resume.mobileNotice')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-36 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-accent text-white text-xs font-semibold hover:brightness-110 transition-[filter]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {t('resume.openNewTab')}
              </a>
              <a
                href={pdfUrl}
                download="Byunghoon-Kang-Resume.pdf"
                className="flex-1 min-w-36 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-neutral-900 text-gray-800 dark:text-gray-100 text-xs font-semibold hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {t('resume.download')}
              </a>
            </div>
          </section>

          {/* Structured Career Highlights */}
          <section className="space-y-3 pb-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {t('resume.summaryHeading')}
            </h3>
            <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
              {t('about.summary')}
            </p>
            <ul className="space-y-3 border-l-2 border-gray-200 dark:border-white/15 pl-4 pt-1">
              {EXPERIENCE_KEYS.map((key) => (
                <li key={key}>
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {t(`about.experience.${key}.title`)}
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                    {t(`about.experience.${key}.desc`)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-neutral-900">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-white dark:bg-neutral-800 border-b border-gray-200 dark:border-white/10 flex-shrink-0">
        <span className="text-xs text-gray-500 dark:text-gray-400">{t('resume.filename')}</span>
        <div className="flex items-center gap-1">
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-2 py-1 rounded text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {t('resume.openNewTab')}
          </a>
          <a
            href={pdfUrl}
            download="Byunghoon-Kang-Resume.pdf"
            className="flex items-center gap-1.5 px-2 py-1 rounded text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            {t('resume.download')}
          </a>
        </div>
      </div>

      {/* PDF viewer — browser-native rendering */}
      <iframe
        src={pdfUrl}
        title={t('resume.frameTitle')}
        className="flex-1 w-full border-0"
      />
    </div>
  );
}
