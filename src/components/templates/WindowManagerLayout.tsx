import { useCallback, useState } from 'react';
import { useWindowStore } from '../../store/windowStore';
import { usePrefsStore } from '../../store/prefsStore';
import { useGlobalShortcuts } from '../../hooks/useGlobalShortcuts';
import { Desktop } from '../organisms/Desktop';
import { WindowFrame } from '../organisms/WindowFrame';
import { SnapPreview } from '../organisms/SnapPreview';
import { Taskbar } from '../organisms/Taskbar';
import { CommandPalette } from '../organisms/CommandPalette';

export function WindowManagerLayout() {
  const windows = useWindowStore((state) => state.windows);
  // Shell theme: a `dark` class here scopes Tailwind's dark variants to the
  // chrome (Desktop/Taskbar/window frames), never leaking into app content.
  const theme = usePrefsStore((state) => state.theme);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  const togglePalette = useCallback(() => {
    setIsPaletteOpen((open) => !open);
  }, []);

  const closePalette = useCallback(() => {
    setIsPaletteOpen(false);
  }, []);

  useGlobalShortcuts({ onTogglePalette: togglePalette });

  return (
    <div className={`relative w-screen h-screen overflow-hidden bg-black ${theme === 'dark' ? 'dark' : ''}`}>
      <Desktop />

      {windows.map((win) => (
        <WindowFrame key={win.id} window={win} />
      ))}

      <SnapPreview />

      <Taskbar />

      <CommandPalette isOpen={isPaletteOpen} onClose={closePalette} />
    </div>
  );
}
