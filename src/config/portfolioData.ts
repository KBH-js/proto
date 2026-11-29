/**
 * Shared portfolio content structure consumed by both AboutApp (desktop window)
 * and ReaderLayout (single-page web view) so metrics, experience, decisions,
 * and tech stack never drift between views.
 */

export const IMPACT_METRICS = [
  { key: 'microApps', value: '10+' },
  { key: 'compilerMemos', value: '2,400+' },
  { key: 'verifyWait', value: '3.5h → 0.5h' },
  { key: 'orgMembers', value: '100k+' },
] as const;

export const EXPERIENCE_KEYS = ['aiPlatform', 'cloudPlatform', 'tmax'] as const;

export const DECISION_KEYS = ['boundary', 'compiler'] as const;

export const STACK_GROUPS: {
  key: 'core' | 'libraries' | 'architecture' | 'testing' | 'ai';
  items: string[];
}[] = [
  { key: 'core', items: ['TypeScript', 'HTML', 'CSS'] },
  { key: 'libraries', items: ['React 19', 'TanStack Query', 'Zustand', 'Tailwind CSS'] },
  { key: 'architecture', items: ['Module Federation', 'Rspack', 'pnpm Monorepo'] },
  { key: 'testing', items: ['Vitest', 'Playwright', 'MSW', 'GitHub Actions'] },
  { key: 'ai', items: ['Claude Code', 'Cursor', 'MCP'] },
];
