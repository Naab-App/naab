// @ts-check
/**
 * Prettier plugin that removes blank lines between adjacent JSX elements.
 *
 * Must be listed LAST in the prettier `plugins` array so its parsers take
 * precedence. It chains with @trivago/prettier-plugin-sort-imports by
 * importing and calling its preprocess before applying its own transform.
 */
import { parsers as babelParsers } from 'prettier/plugins/babel';
import { parsers as typescriptParsers } from 'prettier/plugins/typescript';

let trivagoPreprocess;
try {
  const trivago = await import('@trivago/prettier-plugin-sort-imports');
  const trivagoDefault = trivago.default ?? trivago;
  trivagoPreprocess = trivagoDefault.parsers?.typescript?.preprocess;
} catch {
  trivagoPreprocess = undefined;
}

function lineEndsWithJsxBoundary(line) {
  const t = line.trimEnd();

  return t.endsWith('/>') || (t.endsWith('>') && t.includes('<'));
}

function lineStartsWithJsxOpen(line) {
  const t = line.trimStart();

  return t.startsWith('<') && /^<\w|^<\/\w/.test(t);
}

function lineStartsWithJsxExpression(line) {
  const t = line.trimStart();

  return t.startsWith('{') && !t.startsWith('{/*');
}

function lineEndsWithJsxExpressionClose(line) {
  const t = line.trimEnd();

  return t.endsWith('}') || t.endsWith(')}');
}

function removeBlankLinesBetweenJsx(text) {
  const lines = text.split('\n');
  const result = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    result.push(line);

    if (lineEndsWithJsxBoundary(line) || lineEndsWithJsxExpressionClose(line)) {
      let j = i + 1;
      const blanks = [];

      while (j < lines.length && lines[j].trim() === '') {
        blanks.push(lines[j]);
        j++;
      }

      if (
        blanks.length > 0 &&
        j < lines.length &&
        (lineStartsWithJsxOpen(lines[j]) ||
          lineStartsWithJsxExpression(lines[j]))
      ) {
        i = j;
        continue;
      }

      for (const blank of blanks) {
        result.push(blank);
      }
      i = j;
      continue;
    }

    i++;
  }

  return result.join('\n');
}

function chainedPreprocess(text, options) {
  const sorted = trivagoPreprocess ? trivagoPreprocess(text, options) : text;

  return removeBlankLinesBetweenJsx(sorted);
}

export default {
  parsers: {
    typescript: {
      ...typescriptParsers.typescript,
      preprocess: chainedPreprocess
    },
    babel: {
      ...babelParsers.babel,
      preprocess: chainedPreprocess
    }
  }
};
