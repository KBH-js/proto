import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LiquidGlass } from '@proto/shared/glass';
import {
  Activity,
  BookOpen,
  Download,
  Github,
  Languages,
  Linkedin,
  Mail,
  Moon,
  Package,
  Search,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { useAppRegistry } from '../../registry/appRegistry';
import { usePrefsStore } from '../../store/prefsStore';
import { useTranslation, translateAppTitle } from '../../i18n';
import { useAppLauncher } from '../../hooks/useAppLauncher';
import { useCopyEmail } from '../../hooks/useCopyEmail';
import { runFaultRecoveryDemo, runPollingGateDemo } from '../../federation/demoScenarios';
import { portfolioConfig } from '../../config/portfolio.config';
import { TASKBAR_Z_INDEX } from '../../types/window.types';
import { isSmallScreen } from '../../utils/device';
import { getAppIcon } from '../shared/appIcons';

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

type CommandGroupId = 'apps' | 'demos' | 'prefs' | 'contact';

interface CommandItem {
  id: string;
  group: CommandGroupId;
  label: string;
  subtitle?: string;
  keywords: string;
  icon: ReactNode;
  run: () => void;
}

const GROUP_ORDER: readonly CommandGroupId[] = ['apps', 'demos', 'prefs', 'contact'];

function triggerResumeDownload(): void {
  const anchor = document.createElement('a');
  anchor.href = portfolioConfig.resume.pdfUrl;
  anchor.download = 'Byunghoon-Kang-Resume.pdf';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

/**
 * Spotlight-style command palette (Cmd/Ctrl+K).
 * Returns null while closed so no dialog landmark exists in the DOM at boot.
 */
export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  if (!isOpen) return null;
  return <CommandPaletteDialog onClose={onClose} />;
}

function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const { t, locale } = useTranslation();
  const theme = usePrefsStore((s) => s.theme);
  const toggleTheme = usePrefsStore((s) => s.toggleTheme);
  const toggleLocale = usePrefsStore((s) => s.toggleLocale);
  const setViewMode = usePrefsStore((s) => s.setViewMode);
  const entries = useAppRegistry((s) => s.entries);
  const launchApp = useAppLauncher();
  const copyEmail = useCopyEmail();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const groupLabels: Record<CommandGroupId, string> = useMemo(
    () => ({
      apps: t('palette.groupApps'),
      demos: t('palette.groupDemos'),
      prefs: t('palette.groupPrefs'),
      contact: t('palette.groupContact'),
    }),
    [t],
  );

  const items: CommandItem[] = useMemo(() => {
    const appItems: CommandItem[] = Object.values(entries).map(({ defaultConfig: app }) => {
      const AppIcon = getAppIcon(app.icon) ?? Package;
      const localizedTitle = translateAppTitle(t, app.componentType, app.title);
      const extraKeywords =
        app.componentType === 'inspector' ? `${t('inspector.title')} federation` : '';

      return {
        id: `app:${app.componentType}`,
        group: 'apps',
        label: localizedTitle,
        subtitle: localizedTitle !== app.title ? app.title : undefined,
        keywords: `${app.componentType} ${app.title} ${localizedTitle} ${extraKeywords}`,
        icon: <AppIcon className="w-4 h-4" />,
        run: () => launchApp(app),
      };
    });

    const allDemoItems: CommandItem[] = [
      {
        id: 'demo:recovery',
        group: 'demos',
        label: t('inspector.demoRecovery'),
        keywords: 'demo fault recovery chaos error boundary retry',
        icon: <ShieldAlert className="w-4 h-4" />,
        run: () => runFaultRecoveryDemo(),
      },
      {
        id: 'demo:polling',
        group: 'demos',
        label: t('inspector.demoPolling'),
        keywords: 'demo polling gate visibility occlusion compute network',
        icon: <Activity className="w-4 h-4" />,
        run: () => runPollingGateDemo(),
      },
    ];
    // The polling demo compares two windows side by side — desktop only.
    const demoItems = isSmallScreen()
      ? allDemoItems.filter((item) => item.id !== 'demo:polling')
      : allDemoItems;

    const prefItems: CommandItem[] = [
      {
        id: 'pref:theme',
        group: 'prefs',
        label: theme === 'dark' ? t('taskbar.toLight') : t('taskbar.toDark'),
        keywords: 'theme dark light mode appearance',
        icon: theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />,
        run: toggleTheme,
      },
      {
        id: 'pref:locale',
        group: 'prefs',
        label: locale === 'ko' ? t('taskbar.toEnglish') : t('taskbar.toKorean'),
        keywords: 'language locale korean english i18n',
        icon: <Languages className="w-4 h-4" />,
        run: toggleLocale,
      },
      {
        id: 'pref:reader',
        group: 'prefs',
        label: t('taskbar.readerMode'),
        keywords: 'reader simple web view mode document',
        icon: <BookOpen className="w-4 h-4" />,
        run: () => setViewMode('reader'),
      },
    ];

    const contactItems: CommandItem[] = [
      {
        id: 'contact:email',
        group: 'contact',
        label: t('taskbar.copyEmail'),
        subtitle: portfolioConfig.owner.email,
        keywords: `email contact mail copy ${portfolioConfig.owner.email}`,
        icon: <Mail className="w-4 h-4" />,
        run: () => {
          void copyEmail(portfolioConfig.owner.email);
        },
      },
      {
        id: 'contact:resume-pdf',
        group: 'contact',
        label: t('palette.downloadResume'),
        subtitle: t('resume.filename'),
        keywords: 'resume pdf download cv',
        icon: <Download className="w-4 h-4" />,
        run: triggerResumeDownload,
      },
      {
        id: 'contact:github',
        group: 'contact',
        label: 'GitHub',
        subtitle: t('taskbar.githubDesc'),
        keywords: 'github source code repository',
        icon: <Github className="w-4 h-4" />,
        run: () => window.open(portfolioConfig.links.github, '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'contact:linkedin',
        group: 'contact',
        label: 'LinkedIn',
        subtitle: t('taskbar.linkedinDesc'),
        keywords: 'linkedin profile career',
        icon: <Linkedin className="w-4 h-4" />,
        run: () => window.open(portfolioConfig.links.linkedin, '_blank', 'noopener,noreferrer'),
      },
    ];

    return [...appItems, ...demoItems, ...prefItems, ...contactItems];
  }, [entries, t, locale, theme, launchApp, toggleTheme, toggleLocale, setViewMode, copyEmail]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.subtitle?.toLowerCase().includes(q) ?? false) ||
        item.keywords.toLowerCase().includes(q),
    );
  }, [items, query]);

  const safeActiveIndex =
    filteredItems.length === 0 ? -1 : Math.min(activeIndex, filteredItems.length - 1);

  useEffect(() => {
    if (safeActiveIndex < 0) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-command-index="${safeActiveIndex}"]`,
    );
    activeEl?.scrollIntoView?.({ block: 'nearest' });
  }, [safeActiveIndex]);

  const executeItem = (item: CommandItem) => {
    item.run();
    onClose();
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filteredItems.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filteredItems.length === 0) return;
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = safeActiveIndex >= 0 ? filteredItems[safeActiveIndex] : undefined;
      if (target) {
        executeItem(target);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  const groupedSections = useMemo(() => {
    const indexed = filteredItems.map((item, flatIndex) => ({ item, flatIndex }));
    return GROUP_ORDER.map((groupId) => ({
      groupId,
      title: groupLabels[groupId],
      entries: indexed.filter((entry) => entry.item.group === groupId),
    })).filter((section) => section.entries.length > 0);
  }, [filteredItems, groupLabels]);

  return createPortal(
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-start justify-center pt-20 sm:pt-28 px-4"
        style={{ zIndex: TASKBAR_Z_INDEX + 2 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
      >
        <LiquidGlass
          as="div"
          variant="menu"
          role="dialog"
          aria-modal="true"
          aria-label="Command Palette"
          className="w-full max-w-lg flex flex-col overflow-hidden shadow-2xl"
        >
          {/* Search Input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-black/10 dark:border-white/10">
            <Search className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={groupedSections.length > 0}
              aria-controls="command-palette-listbox"
              aria-activedescendant={
                safeActiveIndex >= 0 ? `command-palette-option-${safeActiveIndex}` : undefined
              }
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={t('palette.placeholder')}
              aria-label={t('palette.placeholder')}
              data-testid="command-palette-input"
              className="flex-1 bg-transparent text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:outline-none"
            />
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-2xs font-mono text-gray-500 dark:text-gray-400">
              Esc
            </kbd>
          </div>

          {/* Results List */}
          <div
            ref={listRef}
            id="command-palette-listbox"
            role="listbox"
            aria-label={t('palette.placeholder')}
            className="max-h-80 overflow-y-auto p-2 space-y-2"
          >
            {groupedSections.length === 0 ? (
              <div role="presentation" className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                {t('palette.empty')}
              </div>
            ) : (
              groupedSections.map((section) => (
                <div
                  key={section.groupId}
                  role="group"
                  aria-labelledby={`command-palette-group-${section.groupId}`}
                  className="space-y-0.5"
                >
                  <p
                    id={`command-palette-group-${section.groupId}`}
                    role="presentation"
                    className="px-2.5 py-1 text-2xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                  >
                    {section.title}
                  </p>
                  {section.entries.map(({ item, flatIndex }) => {
                    const isActive = flatIndex === safeActiveIndex;
                    return (
                      <button
                        key={item.id}
                        id={`command-palette-option-${flatIndex}`}
                        type="button"
                        role="option"
                        tabIndex={-1}
                        data-command-index={flatIndex}
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => executeItem(item)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                          isActive
                            ? 'bg-black/10 dark:bg-white/15 text-gray-900 dark:text-white'
                            : 'text-gray-700 dark:text-gray-200 hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <span
                          className={`flex-shrink-0 ${
                            isActive
                              ? 'text-accent'
                              : 'text-gray-500 dark:text-gray-400'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span className="flex-1 min-w-0 truncate text-sm font-medium">
                          {item.label}
                        </span>
                        {item.subtitle && (
                          <span className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-44">
                            {item.subtitle}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          {/* Footer Hints */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t border-black/10 dark:border-white/10 bg-white/20 dark:bg-black/20 text-2xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">↑↓</kbd>
                {t('palette.hintNav')}
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">↵</kbd>
                {t('palette.hintRun')}
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">Esc</kbd>
                {t('palette.hintClose')}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">Alt+W</kbd>
                {t('palette.hintCloseWin')}
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">Alt+[/]</kbd>
                {t('palette.hintCycleWin')}
              </span>
            </div>
          </div>
        </LiquidGlass>
      </div>
    </div>,
    document.body,
  );
}
