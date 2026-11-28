import { describe, it, expect, beforeEach } from 'vitest';
import { detectLocale, usePrefsStore } from './prefsStore';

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
