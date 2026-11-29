// @vitest-environment node
import { describe, it } from 'vitest';
import { RuleTester } from 'eslint';
import rule from './no-untranslated-ui.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
});

tester.run('no-untranslated-ui', rule, {
  valid: [
    "<div aria-label={t('palette.dialogLabel')} />",
    '<iframe title={label} />',
    '<input placeholder="" />', // nothing to translate
    '<span title="⌘K" />', // symbol + single key letter: nothing to translate
    '<h3>KBH-Desktop</h3>', // Latin brand text is out of scope
    '<kbd>Esc</kbd>',
    "new Date(ts).toLocaleTimeString('en-US');",
    'n.toLocaleString(locale);',
  ],
  invalid: [
    { code: '<div aria-label="Command Palette" />', errors: [{ messageId: 'literalAttr' }] },
    { code: '<iframe title="Resume PDF" />', errors: [{ messageId: 'literalAttr' }] },
    { code: "<input placeholder={'Search…'} />", errors: [{ messageId: 'literalAttr' }] },
    { code: '<img alt="프로필" />', errors: [{ messageId: 'literalAttr' }] },
    { code: '<p>불러오는 중</p>', errors: [{ messageId: 'hangulText' }] },
    { code: 'new Date(ts).toLocaleTimeString();', errors: [{ messageId: 'implicitLocale' }] },
    { code: 'd.toLocaleDateString();', errors: [{ messageId: 'implicitLocale' }] },
  ],
});
