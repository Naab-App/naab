const LTR_TO_LOGICAL = {
  pl: 'ps',
  pr: 'pe',
  ml: 'ms',
  mr: 'me',
  'text-left': 'text-start',
  'text-right': 'text-end',
  'float-left': 'float-start',
  'float-right': 'float-end',
  'clear-left': 'clear-start',
  'clear-right': 'clear-end',
  'border-l': 'border-s',
  'border-r': 'border-e',
  'rounded-l': 'rounded-s',
  'rounded-r': 'rounded-e',
  'rounded-tl': 'rounded-ss',
  'rounded-tr': 'rounded-se',
  'rounded-bl': 'rounded-es',
  'rounded-br': 'rounded-ee',
  'scroll-pl': 'scroll-ps',
  'scroll-pr': 'scroll-pe',
  'scroll-ml': 'scroll-ms',
  'scroll-mr': 'scroll-me'
};

const LTR_PREFIXES = Object.keys(LTR_TO_LOGICAL).sort(
  (a, b) => b.length - a.length
);

const LTR_PATTERN = new RegExp(
  '(?:^|\\s|:)(' +
    LTR_PREFIXES.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(
      '|'
    ) +
    ')(?=-|\\s|$)',
  'g'
);

const CSS_UTILITY_FUNCTIONS = new Set([
  'cn',
  'clsx',
  'cva',
  'twMerge',
  'twJoin'
]);

function isInsideCssContext(node) {
  let current = node.parent;
  while (current) {
    if (current.type === 'JSXAttribute') {
      const name = current.name && current.name.name;
      if (name === 'className' || name === 'class') return true;
    }
    if (current.type === 'CallExpression') {
      const callee = current.callee;
      if (
        callee.type === 'Identifier' &&
        CSS_UTILITY_FUNCTIONS.has(callee.name)
      )
        return true;
    }
    current = current.parent;
  }
  return false;
}

function checkStringForLtr(context, node, value) {
  LTR_PATTERN.lastIndex = 0;
  let match;
  while ((match = LTR_PATTERN.exec(value)) !== null) {
    const ltrClass = match[1];
    const logicalClass = LTR_TO_LOGICAL[ltrClass];

    context.report({
      node,
      message: `Use logical property "${logicalClass}" instead of LTR-specific "${ltrClass}" for RTL support.`,
      fix(fixer) {
        if (node.type !== 'Literal') return null;
        const fixed = node.raw.replace(
          new RegExp(
            '(?<=^["\']|\\s|:)' +
              ltrClass.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
              '(?=-|\\s|["\']$)',
            'g'
          ),
          logicalClass
        );
        return fixer.replaceText(node, fixed);
      }
    });
  }
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow LTR-specific Tailwind classes — use logical properties (start/end) for RTL support'
    },
    fixable: 'code',
    schema: []
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value !== 'string') return;
        if (!isInsideCssContext(node)) return;
        checkStringForLtr(context, node, node.value);
      },
      TemplateLiteral(node) {
        if (!isInsideCssContext(node)) return;
        for (const quasi of node.quasis) {
          checkStringForLtr(context, quasi, quasi.value.raw);
        }
      }
    };
  }
};
