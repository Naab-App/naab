import { extname, join, normalize } from 'node:path';
import { readFileSync } from 'node:fs';
import {
  REPO_ROOT,
  createScriptCommand,
  formatRelative,
  hasIgnoredSegment,
  type Task
} from './helpers';

const AR_PATH = join(REPO_ROOT, 'src', 'integrations', 'i18n', 'locales', 'ar.json');
const EN_PATH = join(REPO_ROOT, 'src', 'integrations', 'i18n', 'locales', 'en.json');

const SCAN_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);
const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/build/',
  '/.cache/',
  '/coverage/',
  '/.vite/'
] as const;

const PLURAL_SUFFIX_REGEX = /_(zero|one|two|few|many|other)$/;
const KEY_LIKE_REGEX = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)+$/;
const LITERAL_STRING_REGEX = /(['"])((?:\\[\s\S]|(?!\1)[^\\\n])*)\1/g;
const I18N_TEMPLATE_REGEX =
  /(?:\bt\s*\(\s*|\bi18n\.t\s*\(\s*|\bi18nKey\s*[:=]\s*\{?\s*)`((?:\\[\s\S]|[^`\\])*)`/g;

interface ParityOptions {
  json: boolean;
}

interface UnusedOptions {
  json: boolean;
  intersection: boolean;
  showSamples: boolean;
}

interface TemplatePattern {
  prefix: string;
  suffix: string;
}

interface Usage {
  literals: Set<string>;
  templates: TemplatePattern[];
}

export function buildI18nTasks(): Task[] {
  return [
    {
      label: 'i18n-parity',
      cmd: createScriptCommand('i18n.ts', ['parity']),
      group: 'i18n-parity'
    },
    {
      label: 'i18n-unused',
      cmd: createScriptCommand('i18n.ts', ['unused']),
      group: 'i18n-unused'
    }
  ];
}

function flattenKeys(obj: Record<string, unknown>, prefix = ''): Set<string> {
  const keys = new Set<string>();

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const nestedKey of flattenKeys(
        value as Record<string, unknown>,
        fullKey
      )) {
        keys.add(nestedKey);
      }
      continue;
    }

    keys.add(fullKey);
  }

  return keys;
}

function stripPluralSuffix(key: string): string {
  return key.replace(/_(zero|one|two|few|many|other)$/, '');
}

function sortKeys(keys: Iterable<string>): string[] {
  return [...keys].sort((left, right) => left.localeCompare(right));
}

function parseParityArgs(argv: string[]): ParityOptions {
  return {
    json: argv.includes('--json')
  };
}

function runParityCheck(argv: string[]): void {
  const options = parseParityArgs(argv);
  const start = performance.now();
  const arJson = JSON.parse(readFileSync(AR_PATH, 'utf8')) as Record<
    string,
    unknown
  >;
  const enJson = JSON.parse(readFileSync(EN_PATH, 'utf8')) as Record<
    string,
    unknown
  >;

  const arKeys = flattenKeys(arJson);
  const enKeys = flattenKeys(enJson);

  const arBaseKeys = new Set([...arKeys].map(stripPluralSuffix));
  const enBaseKeys = new Set([...enKeys].map(stripPluralSuffix));

  const missingInAr = sortKeys(
    [...enBaseKeys].filter((key) => !arBaseKeys.has(key))
  );
  const missingInEn = sortKeys(
    [...arBaseKeys].filter((key) => !enBaseKeys.has(key))
  );
  const durationMs = Math.round(performance.now() - start);

  if (options.json) {
    console.log(
      JSON.stringify(
        {
          localeFiles: {
            ar: formatRelative(AR_PATH),
            en: formatRelative(EN_PATH)
          },
          counts: {
            ar: arKeys.size,
            en: enKeys.size
          },
          missingInAr,
          missingInEn,
          durationMs
        },
        null,
        2
      )
    );

    process.exit(missingInAr.length > 0 || missingInEn.length > 0 ? 1 : 0);
  }

  console.log(
    `Locales scanned: ar.json (${arKeys.size}) | en.json (${enKeys.size})`
  );

  if (missingInAr.length === 0 && missingInEn.length === 0) {
    console.log();
    console.log(`Parity OK: all locale keys are aligned (${durationMs}ms).`);
    process.exit(0);
  }

  if (missingInAr.length > 0) {
    console.log();
    console.log(`Missing in ar.json (${missingInAr.length}):`);
    for (const key of missingInAr) {
      console.log(`- ${key}`);
    }
  }

  if (missingInEn.length > 0) {
    console.log();
    console.log(`Missing in en.json (${missingInEn.length}):`);
    for (const key of missingInEn) {
      console.log(`- ${key}`);
    }
  }

  console.log();
  console.log(
    `Parity failed: ${missingInAr.length + missingInEn.length} mismatched key(s) (${durationMs}ms).`
  );
  process.exit(1);
}

function parseUnusedArgs(argv: string[]): UnusedOptions {
  return {
    json: argv.includes('--json'),
    intersection: !argv.includes('--en-only'),
    showSamples: argv.includes('--samples')
  };
}

async function listCodeFiles(): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob('**/*');

  for await (const file of glob.scan({ cwd: REPO_ROOT, onlyFiles: true })) {
    if (hasIgnoredSegment(file, IGNORED_SEGMENTS)) {
      continue;
    }

    if (!SCAN_EXTENSIONS.has(extname(file))) {
      continue;
    }

    files.push(normalize(join(REPO_ROOT, file)));
  }

  return files.sort();
}

function flattenLocale(value: unknown, prefix: string, keys: Set<string>): void {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return;
  }

  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === 'object' && !Array.isArray(child)) {
      flattenLocale(child, path, keys);
      continue;
    }

    keys.add(path);
  }
}

function loadLocale(filePath: string): Set<string> {
  const data = JSON.parse(readFileSync(filePath, 'utf8'));
  const keys = new Set<string>();
  flattenLocale(data, '', keys);

  return keys;
}

function pluralBaseOf(key: string): string | null {
  return PLURAL_SUFFIX_REGEX.test(key)
    ? key.replace(PLURAL_SUFFIX_REGEX, '')
    : null;
}

function collectUsageFromFile(filePath: string, usage: Usage): void {
  const content = readFileSync(filePath, 'utf8');

  LITERAL_STRING_REGEX.lastIndex = 0;
  let literalMatch: RegExpExecArray | null = null;
  while ((literalMatch = LITERAL_STRING_REGEX.exec(content))) {
    const value = literalMatch[2];
    if (KEY_LIKE_REGEX.test(value)) {
      usage.literals.add(value);
    }
  }

  I18N_TEMPLATE_REGEX.lastIndex = 0;
  let templateMatch: RegExpExecArray | null = null;
  while ((templateMatch = I18N_TEMPLATE_REGEX.exec(content))) {
    const template = templateMatch[1];

    if (!template.includes('${')) {
      if (KEY_LIKE_REGEX.test(template)) {
        usage.literals.add(template);
      }
      continue;
    }

    const firstVariable = template.indexOf('${');
    const lastBrace = template.lastIndexOf('}');
    const prefix = template.slice(0, firstVariable);
    const suffix = lastBrace >= 0 ? template.slice(lastBrace + 1) : '';
    usage.templates.push({ prefix, suffix });
  }
}

function templateMatches(key: string, pattern: TemplatePattern): boolean {
  if (pattern.prefix === '' && pattern.suffix === '') {
    return true;
  }

  return (
    key.length >= pattern.prefix.length + pattern.suffix.length &&
    key.startsWith(pattern.prefix) &&
    key.endsWith(pattern.suffix)
  );
}

function isKeyUsed(key: string, usage: Usage): boolean {
  if (usage.literals.has(key)) {
    return true;
  }

  const pluralBase = pluralBaseOf(key);
  if (pluralBase && usage.literals.has(pluralBase)) {
    return true;
  }

  for (const pattern of usage.templates) {
    if (templateMatches(key, pattern)) {
      return true;
    }

    if (pluralBase && templateMatches(pluralBase, pattern)) {
      return true;
    }
  }

  return false;
}

async function runUnusedCheck(argv: string[]): Promise<void> {
  const options = parseUnusedArgs(argv);
  const enKeys = loadLocale(EN_PATH);
  const arKeys = loadLocale(AR_PATH);
  const candidateKeys = options.intersection
    ? [...enKeys].filter((key) => arKeys.has(key))
    : [...enKeys];

  const codeFiles = await listCodeFiles();
  const usage: Usage = { literals: new Set<string>(), templates: [] };

  for (const file of codeFiles) {
    if (file === EN_PATH || file === AR_PATH) {
      continue;
    }

    collectUsageFromFile(file, usage);
  }

  const unused = candidateKeys
    .filter((key) => !isKeyUsed(key, usage))
    .sort((left, right) => left.localeCompare(right));

  if (options.json) {
    console.log(
      JSON.stringify(
        {
          repoRoot: REPO_ROOT,
          enLocale: formatRelative(EN_PATH),
          arLocale: formatRelative(AR_PATH),
          enKeyCount: enKeys.size,
          arKeyCount: arKeys.size,
          candidateCount: candidateKeys.length,
          scope: options.intersection
            ? 'keys present in both locales'
            : 'keys present in en.json',
          usageStats: {
            literalUsages: usage.literals.size,
            templatePatterns: usage.templates.length
          },
          unusedCount: unused.length,
          unused
        },
        null,
        2
      )
    );

    process.exit(unused.length > 0 ? 1 : 0);
  }

  console.log('Locales scanned:');
  console.log(`- ${formatRelative(EN_PATH)} (${enKeys.size} keys)`);
  console.log(`- ${formatRelative(AR_PATH)} (${arKeys.size} keys)`);
  console.log(
    `Scope: ${
      options.intersection
        ? 'keys present in both locales'
        : 'keys present in en.json'
    } (${candidateKeys.length} keys)`
  );
  console.log(
    `Code files scanned: ${codeFiles.length} | literal references: ${usage.literals.size} | template patterns: ${usage.templates.length}`
  );
  console.log(`Unused i18n keys: ${unused.length}`);

  if (unused.length === 0) {
    console.log();
    console.log('No unused i18n keys found.');
    process.exit(0);
  }

  console.log();
  console.log('Unused i18n keys:');
  for (const key of unused) {
    console.log(`- ${key}`);
  }

  if (options.showSamples) {
    console.log();
    console.log(
      `Sample literal references (${Math.min(20, usage.literals.size)} of ${usage.literals.size}):`
    );
    for (const literal of [...usage.literals].slice(0, 20)) {
      console.log(`- ${literal}`);
    }

    console.log();
    console.log(
      `Sample template patterns (${Math.min(20, usage.templates.length)} of ${usage.templates.length}):`
    );
    for (const pattern of usage.templates.slice(0, 20)) {
      console.log(`- prefix="${pattern.prefix}" suffix="${pattern.suffix}"`);
    }
  }

  process.exit(1);
}

async function main(): Promise<void> {
  const [mode = 'parity', ...restArgs] = process.argv.slice(2);

  if (mode === 'parity') {
    runParityCheck(restArgs);
    return;
  }

  if (mode === 'unused') {
    await runUnusedCheck(restArgs);
    return;
  }

  console.error(`Unknown i18n mode: ${mode}`);
  process.exit(1);
}

if (import.meta.main) {
  await main();
}
