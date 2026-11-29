import { describe, it, expect } from 'vitest';
import { ko } from './locales/ko';
import { en } from './locales/en';
import { localeSwitch, translate } from '.';
import { dictionaries as networkDicts } from '../../packages/remote-network/src/i18n';
import { dictionaries as computeDicts } from '../../packages/remote-compute/src/i18n';

/**
 * Locale VALUE integrity. `Resources = typeof ko` only proves the two bundles
 * share a key set — it says nothing about what the strings contain, so a
 * Korean phrase pasted into `en`, a mixed-script label, or a toggle that
 * advertises the wrong language all type-check. These assertions cover that.
 */

const HANGUL = /[\u3131-\u318E\uAC00-\uD7A3]/;

function leaves(node: unknown, prefix = ''): [string, string][] {
  if (typeof node === 'string') return [[prefix, node]];
  return Object.entries(node as Record<string, unknown>).flatMap(([k, v]) =>
    leaves(v, prefix ? `${prefix}.${k}` : k),
  );
}

const bundles = {
  shell: { ko, en },
  'remote-network': networkDicts,
  'remote-compute': computeDicts,
};

describe.each(Object.entries(bundles))('%s locale bundle', (_name, { ko: koDict, en: enDict }) => {
  it('en contains no Hangul (untranslated Korean leaking into English)', () => {
    const leaked = leaves(enDict).filter(([, v]) => HANGUL.test(v));
    expect(leaked).toEqual([]);
  });

  it('every ko value differs from en unless it is a language-neutral token', () => {
    const enMap = new Map(leaves(enDict));
    // Identical strings are only OK when there is nothing to translate
    // (product names, acronyms, symbols, file names). Anything with Latin
    // words AND identical in both means ko was never translated.
    const NEUTRAL = /^[A-Z0-9 .,·&/()+\-—:{}%]+$|^[\w.-]+\.pdf$|^(Core|Libraries|Architecture|Testing & CI|AI Tools|Playwright E2E|vCPU|vCPUs?|CIDR|DHCP|MTU|HA|RAM|VM)$/;
    const untranslated = leaves(koDict).filter(
      ([k, v]) => enMap.get(k) === v && /[a-z]/i.test(v) && !NEUTRAL.test(v),
    );
    expect(untranslated).toEqual([]);
  });

  it('placeholders match between ko and en', () => {
    const enMap = new Map(leaves(enDict));
    const vars = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
    const mismatched = leaves(koDict)
      .filter(([k, v]) => JSON.stringify(vars(v)) !== JSON.stringify(vars(enMap.get(k) ?? '')))
      .map(([k]) => k);
    expect(mismatched).toEqual([]);
  });
});

describe('language switch control', () => {
  it('advertises the TARGET locale, labelled in that target language', () => {
    expect(localeSwitch('ko')).toEqual({ target: 'en', label: 'Switch to English', short: 'EN' });
    expect(localeSwitch('en')).toEqual({ target: 'ko', label: '한국어로 전환', short: 'KO' });
  });

  it('switch label is written in its own script (no mixed "English로 전환")', () => {
    expect(HANGUL.test(translate('ko', 'taskbar.switchToLocale'))).toBe(true);
    expect(translate('ko', 'taskbar.switchToLocale')).not.toMatch(/[a-z]/i);
    expect(HANGUL.test(translate('en', 'taskbar.switchToLocale'))).toBe(false);
  });
});
