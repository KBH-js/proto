import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { detectInitialViewMode, detectLocale, usePrefsStore } from './prefsStore';

const withLanguage = (language: string, fn: () => void) => {
  const original = Object.getOwnPropertyDescriptor(Navigator.prototype, 'language');
  Object.defineProperty(navigator, 'language', { value: language, configurable: true });
  try {
    fn();
  } finally {
    delete (navigator as unknown as Record<string, unknown>).language;
    if (original) Object.defineProperty(Navigator.prototype, 'language', original);
  }
};

describe('detectLocale', () => {
  it('returns ko for Korean browser languages', () => {
    withLanguage('ko', () => expect(detectLocale()).toBe('ko'));
    withLanguage('ko-KR', () => expect(detectLocale()).toBe('ko'));
  });

  it('returns en for everything else', () => {
    withLanguage('en-US', () => expect(detectLocale()).toBe('en'));
    withLanguage('ja-JP', () => expect(detectLocale()).toBe('en'));
  });
});

describe('viewMode', () => {
  beforeEach(() => {
    usePrefsStore.setState({ viewMode: 'desktop' });
  });

  it('defaults to desktop and updates via setViewMode', () => {
    expect(usePrefsStore.getState().viewMode).toBe('desktop');

    usePrefsStore.getState().setViewMode('reader');
    expect(usePrefsStore.getState().viewMode).toBe('reader');

    usePrefsStore.getState().setViewMode('desktop');
    expect(usePrefsStore.getState().viewMode).toBe('desktop');
  });

  it('toggles between desktop and reader via toggleViewMode', () => {
    expect(usePrefsStore.getState().viewMode).toBe('desktop');

    usePrefsStore.getState().toggleViewMode();
    expect(usePrefsStore.getState().viewMode).toBe('reader');

    usePrefsStore.getState().toggleViewMode();
    expect(usePrefsStore.getState().viewMode).toBe('desktop');
  });
});

describe('detectInitialViewMode', () => {
  const originalWidth = window.innerWidth;

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', { value: originalWidth, configurable: true });
    window.history.replaceState(null, '', '/');
  });

  it('defaults to reader on narrow mobile viewports and desktop on wide viewports', () => {
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
    expect(detectInitialViewMode()).toBe('reader');

    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    expect(detectInitialViewMode()).toBe('desktop');
  });

  it('honors explicit query overrides even on narrow viewports', () => {
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });

    window.history.replaceState(null, '', '/?view=desktop');
    expect(detectInitialViewMode()).toBe('desktop');

    window.history.replaceState(null, '', '/?app=resume');
    expect(detectInitialViewMode()).toBe('desktop');

    window.history.replaceState(null, '', '/?demo=recovery');
    expect(detectInitialViewMode()).toBe('desktop');
  });
});
