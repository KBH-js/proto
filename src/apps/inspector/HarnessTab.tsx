import {
  ArrowUpRight,
  CheckCircle2,
  FileCode2,
  FlaskConical,
  Globe,
  Languages,
  ShieldCheck,
  Terminal,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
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

// Mirrors eslint-rules/no-raw-colors.js and eslint-rules/no-raw-px.js regexes.
const HEX_COLOR_RE = /#[0-9a-fA-F]{3,8}\b/;
const FUNC_COLOR_RE = /\b(?:rgba?|hsla?)\s*\(/i;
const PX_ARBITRARY_RE = /\[-?\d*\.?\d+px\]/;

interface LintViolation {
  rule: 'local/no-raw-colors' | 'local/no-raw-px';
  match: string;
  suggestionKey: 'hex' | 'func' | 'px';
}

function evaluateSnippet(code: string): LintViolation[] {
  const violations: LintViolation[] = [];

  const hexMatch = code.match(HEX_COLOR_RE);
  if (hexMatch) {
    violations.push({
      rule: 'local/no-raw-colors',
      match: hexMatch[0],
      suggestionKey: 'hex',
    });
  } else {
    const funcMatch = code.match(FUNC_COLOR_RE);
    if (funcMatch) {
      violations.push({
        rule: 'local/no-raw-colors',
        match: funcMatch[0],
        suggestionKey: 'func',
      });
    }
  }

  const pxMatch = code.match(PX_ARBITRARY_RE);
  if (pxMatch) {
    violations.push({
      rule: 'local/no-raw-px',
      match: pxMatch[0],
      suggestionKey: 'px',
    });
  }

  return violations;
}

interface SimulatorPreset {
  id: 'hex' | 'rgb' | 'px' | 'valid';
  code: string;
}

// Construct sample violation snippets from parts so this source file itself
// remains compliant with local/no-raw-colors and local/no-raw-px.
const SIMULATOR_PRESETS: SimulatorPreset[] = [
  {
    id: 'hex',
    code: ['className="bg-[', '#', '1e293b] text-white"'].join(''),
  },
  {
    id: 'rgb',
    code: ['style={{ color: "', 'rgb', '(239, 68, 68)" }}'].join(''),
  },
  {
    id: 'px',
    code: ['className="text-[', '13px] px-[', '10px]"'].join(''),
  },
  {
    id: 'valid',
    code: 'className="text-xs font-semibold text-indigo-600 dark:text-indigo-400"',
  },
];

export function HarnessTab() {
  const { t } = useTranslation();
  const [snippet, setSnippet] = useState<string>(SIMULATOR_PRESETS[0].code);

  const violations = evaluateSnippet(snippet);
  const isPassing = violations.length === 0;

  return (
    <div className="space-y-5">
      {/* Section 1: 6-Stage Quality Gate Pipeline */}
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

      {/* Section 2: Interactive ESLint Guardrail Simulator */}
      <section className="rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 dark:bg-white/5 border-b border-gray-200 dark:border-white/10">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            {t('inspector.simTitle')}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {t('inspector.simCaption')}
          </p>
        </div>

        <div className="p-4 space-y-3">
          {/* Preset chips */}
          <div className="flex flex-wrap gap-1.5">
            {SIMULATOR_PRESETS.map((preset) => {
              const active = snippet === preset.code;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`harness-preset-${preset.id}`}
                  onClick={() => setSnippet(preset.code)}
                  className={`px-2.5 py-1 rounded-lg text-2xs font-medium border transition-colors ${
                    active
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-white/10 dark:bg-neutral-900 dark:text-gray-300 dark:hover:bg-white/10'
                  }`}
                >
                  {t(`inspector.simPresets.${preset.id}`)}
                </button>
              );
            })}
          </div>

          {/* Live snippet editor */}
          <textarea
            data-testid="harness-sim-input"
            aria-label={t('inspector.simTitle')}
            rows={2}
            value={snippet}
            onChange={(e) => setSnippet(e.target.value)}
            spellCheck={false}
            className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 font-mono text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 dark:border-white/10 dark:bg-neutral-950 dark:text-gray-100"
          />

          {/* Live rule evaluation output */}
          <div
            data-testid="harness-sim-result"
            data-status={isPassing ? 'pass' : 'fail'}
            className={`rounded-lg border p-3 text-xs ${
              isPassing
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                : 'border-red-200 bg-red-50/70 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {isPassing ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  <span>{t('inspector.simPass')}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />
                  <span>{t('inspector.simFail')}</span>
                </>
              )}
            </div>

            {violations.length > 0 && (
              <ul className="mt-2.5 space-y-2">
                {violations.map((v) => (
                  <li
                    key={`${v.rule}-${v.match}`}
                    className="rounded-md bg-white/80 dark:bg-neutral-900/70 border border-red-200/70 dark:border-red-500/20 p-2.5 space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300 font-mono text-3xs font-semibold">
                        {v.rule}
                      </span>
                      <code className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-800 dark:bg-white/10 dark:text-gray-200 font-mono text-3xs">
                        {v.match}
                      </code>
                    </div>
                    <p className="text-2xs text-gray-700 dark:text-gray-300">
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {t('inspector.simSuggest')}:{' '}
                      </span>
                      {t(`inspector.simSuggestions.${v.suggestionKey}`)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
