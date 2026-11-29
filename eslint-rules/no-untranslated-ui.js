/**
 * Custom ESLint rule: user-facing text must come from an i18n dictionary.
 *
 * i18n guardrail — the `Resources = typeof ko` type mirror only proves the
 * ko/en bundles share keys; it can't see text that never enters a bundle.
 * This rule closes the three leaks that bypass the dictionaries entirely:
 *
 *   1. string-literal accessible names / hints on JSX
 *      (`aria-label="Command Palette"`, `title="Resume PDF"`, `placeholder`,
 *      `alt`, `aria-description`) — invisible on screen, so review misses them;
 *   2. Hangul in raw JSX text (`<p>불러오는 중</p>`) — renders Korean in the
 *      English UI;
 *   3. zero-argument `toLocale{,Date,Time}String()` — formats in the BROWSER
 *      locale, so an English shell on a Korean OS prints "오후 3:04:05".
 *
 * Brand/proper-noun JSX text in Latin script (`KBH-Desktop`, `Esc`) is out of
 * scope; expression values (`aria-label={t('…')}`) always pass.
 */

const TEXT_ATTRS = new Set(['aria-label', 'aria-description', 'title', 'placeholder', 'alt']);
const HANGUL = /[\u3131-\u318E\uAC00-\uD7A3]/;
const LOCALE_FORMATTERS = new Set(['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']);

/** @type {import('eslint').Rule.RuleModule} */
const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require user-facing JSX text and locale formatting to go through the i18n layer.',
    },
    messages: {
      literalAttr:
        '"{{attr}}" uses a string literal — pass a translated value (e.g. {{attr}}={t(\'…\')}) so it follows the shell locale.',
      hangulText:
        'Raw Korean JSX text — move it into the locale bundles (ko.ts/en.ts or the remote i18n.ts) and render via t().',
      implicitLocale:
        '{{method}}() without a locale formats in the browser locale — pass the shell locale (e.g. locale === \'ko\' ? \'ko-KR\' : \'en-US\').',
    },
    schema: [],
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || !TEXT_ATTRS.has(node.name.name)) return;
        const v = node.value;
        const literal =
          v?.type === 'Literal'
            ? v.value
            : v?.type === 'JSXExpressionContainer' && v.expression.type === 'Literal'
              ? v.expression.value
              : null;
        if (typeof literal === 'string' && /\p{L}{2,}/u.test(literal)) {
          context.report({ node, messageId: 'literalAttr', data: { attr: node.name.name } });
        }
      },
      JSXText(node) {
        if (HANGUL.test(node.value)) context.report({ node, messageId: 'hangulText' });
      },
      CallExpression(node) {
        const callee = node.callee;
        if (
          callee.type === 'MemberExpression' &&
          callee.property.type === 'Identifier' &&
          LOCALE_FORMATTERS.has(callee.property.name) &&
          node.arguments.length === 0
        ) {
          context.report({ node, messageId: 'implicitLocale', data: { method: callee.property.name } });
        }
      },
    };
  },
};

export default rule;
