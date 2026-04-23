const PLACEHOLDER_PATTERNS = [
  /^\.\.\./,
  /^\.{3}\s/,
  /^todo\b/i,
  /^fixme\b/i,
  /^hack\b/i,
  /^xxx\b/i,
  /placeholder/i,
  /implementation here/i,
  /stub/i,
  /add .* here/i,
  /insert .* here/i,
  /your .* here/i,
  /more code/i,
  /rest of/i
];

const WHITELIST_PATTERNS = [
  /^eslint-disable/,
  /^eslint-enable/,
  /^@ts-/,
  /^@type/,
  /^@param/,
  /^@returns/,
  /^@see/,
  /^@example/,
  /^@deprecated/,
  /^@license/,
  /^@copyright/,
  /^!$/
];

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow placeholder comments like "// ...", "// TODO", "// implementation here"'
    },
    fixable: 'code',
    schema: []
  },
  create(context) {
    return {
      Program() {
        const sourceCode = context.sourceCode ?? context.getSourceCode();
        const comments = sourceCode.getAllComments();

        for (const comment of comments) {
          if (comment.type === 'Block' && comment.value.startsWith('*')) {
            continue;
          }

          const trimmed = comment.value.trim();

          if (WHITELIST_PATTERNS.some((p) => p.test(trimmed))) {
            continue;
          }

          if (PLACEHOLDER_PATTERNS.some((p) => p.test(trimmed))) {
            context.report({
              loc: comment.loc,
              message: `Placeholder comment found: "${trimmed}". Remove placeholder comments before committing.`,
              fix(fixer) {
                const [start, end] = comment.range;
                const fullText = sourceCode.getText();
                const lineStart = fullText.lastIndexOf('\n', start - 1) + 1;
                const lineEnd = fullText.indexOf('\n', end);
                const lineEndIndex =
                  lineEnd === -1 ? fullText.length : lineEnd + 1;
                const lineContent = fullText.slice(lineStart, start).trim();
                if (lineContent === '') {
                  return fixer.removeRange([lineStart, lineEndIndex]);
                }
                return fixer.replaceTextRange([start, end], '');
              }
            });
          }
        }
      }
    };
  }
};
