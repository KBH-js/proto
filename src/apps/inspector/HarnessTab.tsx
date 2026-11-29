import {
  ArrowUpRight,
  FileCode2,
  FlaskConical,
  Globe,
  Languages,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from 'lucide-react';
import { portfolioConfig } from '../../config/portfolio.config';
import { useTranslation } from '../../i18n';

interface PipelineStage {
  step: string;
  key: 'hook' | 'lint' | 'i18n' | 'unit' | 'e2e' | 'smoke';
  icon: LucideIcon;
  pathLabel: string;
  href: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    step: '01',
    key: 'hook',
    icon: Terminal,
    pathLabel: '.claude/hooks/lint-changed.mjs',
    href: `${portfolioConfig.repo}/blob/main/.claude/hooks/lint-changed.mjs`,
  },
  {
    step: '02',
    key: 'lint',
    icon: ShieldCheck,
    pathLabel: 'eslint-rules/no-raw-colors.js, no-raw-px.js',
    href: `${portfolioConfig.repo}/tree/main/eslint-rules`,
  },
  {
    step: '03',
    key: 'i18n',
    icon: Languages,
    pathLabel: 'src/i18n/locales/en.ts ↔ ko.ts',
    href: `${portfolioConfig.repo}/blob/main/src/i18n/locales/en.ts`,
  },
  {
    step: '04',
    key: 'unit',
    icon: FlaskConical,
    pathLabel: 'vitest.config.ts',
    href: `${portfolioConfig.repo}/blob/main/vitest.config.ts`,
  },
  {
    step: '05',
    key: 'e2e',
    icon: FileCode2,
    pathLabel: 'e2e/',
    href: `${portfolioConfig.repo}/tree/main/e2e`,
  },
  {
    step: '06',
    key: 'smoke',
    icon: Globe,
    pathLabel: '.github/workflows/deploy-smoke.yml',
    href: `${portfolioConfig.repo}/blob/main/.github/workflows/deploy-smoke.yml`,
  },
];

export function HarnessTab() {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      {/* 6-Stage Quality Gate Pipeline */}
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            {t('inspector.harnessTitle')}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {t('inspector.harnessSubtitle')}
          </p>
        </div>

        <ol className="grid grid-cols-1 @md:grid-cols-2 gap-3">
          {PIPELINE_STAGES.map((stage) => {
            const Icon = stage.icon;
            return (
              <li
                key={stage.step}
                className="flex flex-col justify-between p-3.5 rounded-xl border border-gray-200 bg-gray-50/80 dark:border-white/10 dark:bg-white/5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 text-3xs font-bold font-mono tabular-nums">
                        {stage.step}
                      </span>
                      <Icon className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                      <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {t(`inspector.harnessStages.${stage.key}.title`)}
                      </span>
                    </div>
                    <a
                      href={stage.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-3xs font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 flex-shrink-0"
                    >
                      GitHub
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    {t(`inspector.harnessStages.${stage.key}.desc`)}
                  </p>
                </div>
                <p
                  className="mt-2 text-3xs font-mono text-gray-400 dark:text-gray-500 truncate"
                  title={stage.pathLabel}
                >
                  {stage.pathLabel}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

    </div>
  );
}
