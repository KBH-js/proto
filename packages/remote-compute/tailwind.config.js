// Non-color scales come from the shared token copy; colors are resolved from
// CSS variables (see src/index.css) so they flip with the host `.dark` ancestor.
import { spacing, borderRadius, fontFamily, fontSize, boxShadow } from './src/theme.js';
import containerQueries from '@tailwindcss/container-queries';

/** @type {import('tailwindcss').Config} */
export default {
  // Selector strategy: every utility is emitted scoped to `.remote-compute`
  // descendants, so this remote's stylesheet (injected into the host <head>)
  // can never override the host's own Tailwind classes — e.g. our `.hidden`
  // beating the host's `md:flex`. Utilities only apply BELOW the scope element.
  important: '.remote-compute',
  // The host shell toggles a `dark` class on its root, an ancestor of this
  // remote's DOM. `darkMode:'class'` + CSS-variable tokens = free theme reaction.
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Shared semantic CSS-variable contract (`--remote-*`), scoped per
        // remote root (`.remote-compute` in src/index.css). Using one common
        // variable contract across all remotes prevents later-loaded remotes'
        // Tailwind utilities (`.bg-surface`, `.text-body`, …) from invalidating
        // earlier-loaded remotes when both stylesheets share the host <head>.
        // `accent` falls back to the host shell blue (#0A84FF) outside remotes.
        surface: 'rgb(var(--remote-surface) / <alpha-value>)',
        panel: 'rgb(var(--remote-panel) / <alpha-value>)',
        sunken: 'rgb(var(--remote-sunken) / <alpha-value>)',
        line: 'rgb(var(--remote-line) / <alpha-value>)',
        body: 'rgb(var(--remote-body) / <alpha-value>)',
        muted: 'rgb(var(--remote-muted) / <alpha-value>)',
        faint: 'rgb(var(--remote-faint) / <alpha-value>)',
        accent: 'rgb(var(--remote-accent, 10 132 255) / <alpha-value>)',
        'accent-soft': 'rgb(var(--remote-accent-soft) / <alpha-value>)',
        ok: 'rgb(var(--remote-ok) / <alpha-value>)',
        warn: 'rgb(var(--remote-warn) / <alpha-value>)',
        danger: 'rgb(var(--remote-danger) / <alpha-value>)',
      },
      spacing,
      borderRadius,
      fontFamily,
      fontSize,
      boxShadow,
    },
  },
  // Container queries: embedded in the shell this remote lives in a window
  // that resizes independently of the viewport, so layout breaks on the
  // app root's @container width (ComputeApp adds its own @container class
  // to stay self-contained when run standalone).
  plugins: [containerQueries],
};
