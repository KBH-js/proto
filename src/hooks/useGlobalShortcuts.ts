import { useEffect } from 'react';
import { useWindowStore } from '../store/windowStore';

interface UseGlobalShortcutsOptions {
  onTogglePalette: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/**
 * Shell-wide keyboard shortcuts for desktop window management and Spotlight.
 *
 * - Cmd/Ctrl+K: toggle the Spotlight command palette (always active, even inside inputs)
 * - Alt+W: close the active window (skipped when typing in form controls)
 * - Alt+] / Alt+[: cycle focus across open non-minimized windows
 */
export function useGlobalShortcuts({ onTogglePalette }: UseGlobalShortcutsOptions): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onTogglePalette();
        return;
      }

      if (isEditableTarget(event.target)) return;
      if (!event.altKey || event.ctrlKey || event.metaKey) return;

      const key = event.key.toLowerCase();

      if (key === 'w') {
        const { activeWindowId, closeWindow } = useWindowStore.getState();
        if (activeWindowId) {
          event.preventDefault();
          closeWindow(activeWindowId);
        }
        return;
      }

      if (event.key === ']' || event.key === '[') {
        const { windows, activeWindowId, focusWindow } = useWindowStore.getState();
        const visible = windows.filter((w) => !w.isMinimized);
        if (visible.length === 0) return;

        event.preventDefault();
        const currentIndex = visible.findIndex((w) => w.id === activeWindowId);
        const nextIndex =
          event.key === ']'
            ? currentIndex === -1
              ? 0
              : (currentIndex + 1) % visible.length
            : currentIndex === -1
              ? visible.length - 1
              : (currentIndex - 1 + visible.length) % visible.length;

        focusWindow(visible[nextIndex].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onTogglePalette]);
}
