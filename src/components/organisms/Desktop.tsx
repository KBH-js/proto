import { useMemo } from 'react';
// Wallpaper gradients live in the shared token source (not inline raw color),
// enforced by the `local/no-raw-colors` lint rule.
import { wallpaper } from '@proto/shared/theme';
import { LiquidGlass } from '@proto/shared/glass';
import { BookOpen, Info } from 'lucide-react';
import { useAppRegistry } from '../../registry/appRegistry';
import { usePrefsStore } from '../../store/prefsStore';
import { useWindowStore } from '../../store/windowStore';
import { useTranslation, translateAppTitle } from '../../i18n';
import { portfolioConfig } from '../../config/portfolio.config';
import { TASKBAR_HEIGHT } from '../../types/window.types';
import { DesktopIcon } from '../molecules/DesktopIcon';
import { useAppLauncher } from '../../hooks/useAppLauncher';

/**
 * Desktop component with app launcher icons.
 * Positioned behind all windows with a gradient background.
 * Subscribes to the app registry so icons appear when the
 * remote catalog resolves at runtime.
 */
export function Desktop() {
  const launchApp = useAppLauncher();
  const { t } = useTranslation();
  const theme = usePrefsStore((state) => state.theme);
  const setViewMode = usePrefsStore((state) => state.setViewMode);
  const hasVisibleWindow = useWindowStore((state) => state.windows.some((w) => !w.isMinimized));
  const openWindow = useWindowStore((state) => state.openWindow);
  const entries = useAppRegistry((state) => state.entries);
  const availableApps = useMemo(
    () => Object.values(entries).map((entry) => entry.defaultConfig),
    [entries],
  );

  return (
    <div
      className="absolute inset-0 select-none"
      style={{
        paddingBottom: TASKBAR_HEIGHT,
        zIndex: 0,
      }}
    >
      {/* Wallpaper — swaps with the shell theme */}
      <div
        className="absolute inset-0"
        style={{ background: theme === 'dark' ? wallpaper.dark : wallpaper.light }}
      />

      {/* Ambient watermark — only shown when no window is visible so the empty
          desktop guides first-time visitors without competing with open apps. */}
      {!hasVisibleWindow && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center px-6"
          style={{ bottom: TASKBAR_HEIGHT }}
        >
          <div className="flex flex-col items-center text-center gap-3 max-w-md">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900/80 dark:text-white/85">
                {portfolioConfig.owner.name}
              </h1>
              <p className="text-sm sm:text-base text-slate-700/80 dark:text-white/65">
                {t('about.role')}
              </p>
            </div>

            <p className="text-xs font-mono text-slate-700/75 dark:text-white/55">
              {t('desktop.shortcutHint')}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <LiquidGlass
                as="button"
                type="button"
                variant="button"
                inline
                onClick={() => openWindow('about', 'About')}
                className="pointer-events-auto items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 dark:text-white/90 hover:brightness-110 transition-all"
              >
                <Info className="w-3.5 h-3.5" />
                {t('desktop.openAbout')}
              </LiquidGlass>
              <LiquidGlass
                as="button"
                type="button"
                variant="button"
                inline
                onClick={() => setViewMode('reader')}
                className="pointer-events-auto items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 dark:text-white/90 hover:brightness-110 transition-all"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {t('taskbar.readerMode')}
              </LiquidGlass>
            </div>
          </div>
        </div>
      )}

      {/* Left sidebar Dock — a vertical Liquid Glass rail of app launchers,
          vertically centred against the left edge. Phones get two columns so
          all icons fit on short screens without hidden overflow (windows open
          maximized there, so the wider rail only shows on an empty desktop). */}
      <div className="relative h-full flex items-center pl-3 pointer-events-none">
        <LiquidGlass
          variant="dock"
          className="pointer-events-auto grid grid-cols-2 sm:grid-cols-1 gap-1 p-2 max-h-full overflow-y-auto"
        >
          {availableApps.map((app) => (
            <DesktopIcon
              key={app.componentType}
              icon={app.icon}
              label={translateAppTitle(t, app.componentType, app.title)}
              componentType={app.componentType}
              onLaunch={() => launchApp(app)}
            />
          ))}
        </LiquidGlass>
      </div>
    </div>
  );
}
