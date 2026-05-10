import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, relative, resolve } from 'node:path';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const localesDir = join(srcRoot, 'integrations', 'i18n', 'locales');
const enLocaleFile = normalize(join(localesDir, 'en.json'));
const arLocaleFile = normalize(join(localesDir, 'ar.json'));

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

interface CliOptions {
  json: boolean;
  intersection: boolean;
  showSamples: boolean;
  write: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  return {
    json: argv.includes('--json'),
    intersection: !argv.includes('--en-only'),
    showSamples: argv.includes('--samples'),
    write: argv.includes('--write')
  };
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

async function listCodeFiles(): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob('**/*');

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    const fullPath = normalize(join(repoRoot, file));
    if (isIgnoredPath(file)) {
      continue;
    }
    if (!SCAN_EXTENSIONS.has(extname(file))) {
      continue;
    }
    if (!existsSync(fullPath)) {
      continue;
    }
    files.push(fullPath);
  }

  return files.sort();
}

function flattenLocale(value: unknown, prefix: string, acc: Set<string>): void {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return;
  }

  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === 'object' && !Array.isArray(child)) {
      flattenLocale(child, path, acc);
    } else {
      acc.add(path);
    }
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

interface TemplatePattern {
  prefix: string;
  suffix: string;
}

interface Usage {
  literals: Set<string>;
  templates: TemplatePattern[];
}

function collectUsageFromFile(filePath: string, usage: Usage): void {
  if (!existsSync(filePath)) {
    return;
  }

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

    const firstVar = template.indexOf('${');
    const lastBrace = template.lastIndexOf('}');
    const prefix = template.slice(0, firstVar);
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

  const base = pluralBaseOf(key);
  if (base && usage.literals.has(base)) {
    return true;
  }

  for (const pattern of usage.templates) {
    if (templateMatches(key, pattern)) {
      return true;
    }
    if (base && templateMatches(base, pattern)) {
      return true;
    }
  }

  return false;
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

type JsonObject = Record<string, unknown>;

function readJson(filePath: string): JsonObject {
  return JSON.parse(readFileSync(filePath, 'utf8')) as JsonObject;
}

function writeJson(filePath: string, data: JsonObject): void {
  writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function getValueAtPath(root: JsonObject, path: string[]): unknown {
  let current: unknown = root;
  for (const segment of path) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) {
      return undefined;
    }
    current = (current as JsonObject)[segment];
  }
  return current;
}

function deleteKeyAtPath(root: JsonObject, path: string[]): boolean {
  if (path.length === 0) {
    return false;
  }

  let current: JsonObject = root;
  for (let index = 0; index < path.length - 1; index++) {
    const next = current[path[index]];
    if (!next || typeof next !== 'object' || Array.isArray(next)) {
      return false;
    }
    current = next as JsonObject;
  }

  const leafKey = path[path.length - 1];
  if (!(leafKey in current)) {
    return false;
  }

  if (!isLeafValue(current[leafKey])) {
    return false;
  }

  delete current[leafKey];

  return true;
}

function isLeafValue(value: unknown): boolean {
  if (value === null) {
    return true;
  }
  if (typeof value !== 'object') {
    return true;
  }
  if (Array.isArray(value)) {
    return true;
  }

  return false;
}

function pruneEmptyObjects(root: JsonObject): void {
  for (const [key, value] of Object.entries(root)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      pruneEmptyObjects(value as JsonObject);
      if (Object.keys(value as JsonObject).length === 0) {
        delete root[key];
      }
    }
  }
}

interface DeletionResult {
  removedCandidateKeys: number;
  removedSiblingPlurals: number;
}

function deleteUnusedKeysFromLocale(
  data: JsonObject,
  unusedKeys: readonly string[],
  usage: Usage
): DeletionResult {
  let removedCandidateKeys = 0;
  let removedSiblingPlurals = 0;

  for (const key of unusedKeys) {
    const segments = key.split('.');

    if (deleteKeyAtPath(data, segments)) {
      removedCandidateKeys++;
    }

    const base = pluralBaseOf(key);
    if (!base) {
      continue;
    }

    const leafSegment = segments[segments.length - 1];
    const baseLeafName = leafSegment.replace(PLURAL_SUFFIX_REGEX, '');
    const parentPath = segments.slice(0, -1);
    const parent = getValueAtPath(data, parentPath);

    if (!parent || typeof parent !== 'object' || Array.isArray(parent)) {
      continue;
    }

    const parentObject = parent as JsonObject;
    const baseDottedKey = [...parentPath, baseLeafName].join('.');

    if (usage.literals.has(baseDottedKey)) {
      continue;
    }

    for (const siblingKey of Object.keys(parentObject)) {
      if (!PLURAL_SUFFIX_REGEX.test(siblingKey)) {
        continue;
      }
      if (siblingKey.replace(PLURAL_SUFFIX_REGEX, '') !== baseLeafName) {
        continue;
      }

      const siblingDottedKey = [...parentPath, siblingKey].join('.');
      if (usage.literals.has(siblingDottedKey)) {
        continue;
      }

      if (!isLeafValue(parentObject[siblingKey])) {
        continue;
      }

      delete parentObject[siblingKey];
      removedSiblingPlurals++;
    }
  }

  pruneEmptyObjects(data);

  return { removedCandidateKeys, removedSiblingPlurals };
}

const options = parseCliArgs(process.argv.slice(2));

const enKeys = loadLocale(enLocaleFile);
const arKeys = loadLocale(arLocaleFile);

const candidateKeys = options.intersection
  ? [...enKeys].filter((key) => arKeys.has(key))
  : [...enKeys];

const codeFiles = await listCodeFiles();
const usage: Usage = { literals: new Set<string>(), templates: [] };

for (const file of codeFiles) {
  if (file === enLocaleFile || file === arLocaleFile) {
    continue;
  }
  collectUsageFromFile(file, usage);
}

const unused = candidateKeys.filter((key) => !isKeyUsed(key, usage)).sort();

interface DeletionSummary {
  enRemovedCandidates: number;
  enRemovedSiblingPlurals: number;
  arRemovedCandidates: number;
  arRemovedSiblingPlurals: number;
}

let deletionSummary: DeletionSummary | null = null;

if (options.write && unused.length > 0) {
  const enData = readJson(enLocaleFile);
  const arData = readJson(arLocaleFile);

  const enResult = deleteUnusedKeysFromLocale(enData, unused, usage);
  const arResult = deleteUnusedKeysFromLocale(arData, unused, usage);

  writeJson(enLocaleFile, enData);
  writeJson(arLocaleFile, arData);

  deletionSummary = {
    enRemovedCandidates: enResult.removedCandidateKeys,
    enRemovedSiblingPlurals: enResult.removedSiblingPlurals,
    arRemovedCandidates: arResult.removedCandidateKeys,
    arRemovedSiblingPlurals: arResult.removedSiblingPlurals
  };
}

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        enLocale: formatRelative(enLocaleFile),
        arLocale: formatRelative(arLocaleFile),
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
        write: options.write,
        deletion: deletionSummary,
        unused
      },
      null,
      2
    )
  );
} else {
  console.log(`Locales scanned:`);
  console.log(`  - ${formatRelative(enLocaleFile)} (${enKeys.size} keys)`);
  console.log(`  - ${formatRelative(arLocaleFile)} (${arKeys.size} keys)`);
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
  console.log();

  if (unused.length === 0) {
    console.log('No unused i18n keys found.');
  } else {
    console.log(
      'Unused i18n keys (present in both locales but never referenced):'
    );
    for (const key of unused) {
      console.log(`- ${key}`);
    }
  }

  if (deletionSummary) {
    console.log();
    console.log('Deletion summary:');
    console.log(
      `  - en.json: removed ${deletionSummary.enRemovedCandidates} candidate key(s) + ${deletionSummary.enRemovedSiblingPlurals} sibling plural variant(s)`
    );
    console.log(
      `  - ar.json: removed ${deletionSummary.arRemovedCandidates} candidate key(s) + ${deletionSummary.arRemovedSiblingPlurals} sibling plural variant(s)`
    );
    console.log('  - Empty parent objects pruned recursively.');
  } else if (options.write) {
    console.log();
    console.log('Nothing to delete.');
  } else if (unused.length > 0) {
    console.log();
    console.log('Dry run only. Re-run with --write to delete the keys above.');
  }

  if (options.showSamples) {
    console.log();
    console.log(
      `Sample literal references detected (${Math.min(20, usage.literals.size)} of ${usage.literals.size}):`
    );
    for (const literal of [...usage.literals].slice(0, 20)) {
      console.log(`  - ${literal}`);
    }

    console.log();
    console.log(
      `Sample template patterns detected (${Math.min(20, usage.templates.length)} of ${usage.templates.length}):`
    );
    for (const pattern of usage.templates.slice(0, 20)) {
      console.log(`  - prefix="${pattern.prefix}" suffix="${pattern.suffix}"`);
    }
  }
}

if (unused.length > 0 && !options.write) {
  process.exit(1);
}
