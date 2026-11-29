import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { isSmallScreen } from '../utils/device';

/**
 * User shell preferences (locale, theme, and session view mode).
 *
 * Single source of truth for shell-wide toggles:
 *   - i18n reads `locale` via `useTranslation()` (src/i18n)
 *   - the dark/light shell reads `theme` (WindowManagerLayout / ReaderLayout
 *     toggle a `dark` class on the root; Tailwind runs in darkMode:'class')
 *   - `viewMode` switches between the interactive MFE desktop and the
 *     single-page recruiter reader layout (session-scoped; not persisted).
 *
 * `locale` and `theme` are persisted to localStorage so explicit choices
 * survive reloads.
 */
export type Locale = 'ko' | 'en';
export type Theme = 'dark' | 'light';
export type ViewMode = 'desktop' | 'reader';

/**
 * First-visit locale: Korean browsers get ko, everyone else en. Only feeds
 * the initial state — zustand's persist merge overwrites it whenever a
 * stored preference exists, so an explicit choice always survives reloads.
 */
export function detectLocale(): Locale {
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ko')
    ? 'ko'
    : 'en';
}

export function detectInitialViewMode(): ViewMode {
  if (typeof window === 'undefined') return 'desktop';
  try {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    if (viewParam === 'reader') return 'reader';
    if (viewParam === 'desktop') return 'desktop';
    // Explicit desktop deep-links (?app=, ?open=, ?demo=) always enter desktop mode.
    if (params.has('app') || params.has('open') || params.has('demo')) return 'desktop';
    // Mobile/narrow viewports default to the single-page reader layout for fast scanning.
    return isSmallScreen() ? 'reader' : 'desktop';
  } catch {
    return 'desktop';
  }
}

interface PrefsState {
  locale: Locale;
  theme: Theme;
  viewMode: ViewMode;
  toggleLocale: () => void;
  toggleTheme: () => void;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      locale: detectLocale(),
      theme: 'dark',
      viewMode: detectInitialViewMode(),
      toggleLocale: () => set((s) => ({ locale: s.locale === 'ko' ? 'en' : 'ko' })),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setViewMode: (mode) => set({ viewMode: mode }),
      toggleViewMode: () =>
        set((s) => ({ viewMode: s.viewMode === 'desktop' ? 'reader' : 'desktop' })),
    }),
    {
      name: 'proto-desktop:prefs',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Keep viewMode session-scoped so ?view=reader never sticks across unrelated reloads
      partialize: (s) => ({ locale: s.locale, theme: s.theme }),
    },
  ),
);
