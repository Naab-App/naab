import { readFileSync } from 'node:fs';
import {
  basename,
  dirname,
  extname,
  join,
  normalize,
  relative,
  resolve
} from 'node:path';

const repoRoot = resolve('.');

const ASSET_ROOTS = ['src/assets', 'public'] as const;
const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/build/',
  '/coverage/'
] as const;

const FONT_EXTENSIONS = ['.woff', '.woff2', '.ttf', '.otf', '.eot'] as const;
const IMAGE_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.avif',
  '.bmp',
  '.ico'
] as const;
const VECTOR_EXTENSIONS = ['.svg'] as const;
const PDF_EXTENSIONS = ['.pdf'] as const;
const MEDIA_EXTENSIONS = ['.mp4', '.webm', '.mp3', '.wav', '.ogg'] as const;
const CODE_ICON_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js'] as const;

const STATIC_ASSET_EXTENSIONS = [
  ...FONT_EXTENSIONS,
  ...IMAGE_EXTENSIONS,
  ...VECTOR_EXTENSIONS,
  ...PDF_EXTENSIONS,
  ...MEDIA_EXTENSIONS
] as const;

const SCAN_EXTENSIONS = [
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.css',
  '.scss',
  '.sass',
  '.html',
  '.htm',
  '.json',
  '.md'
] as const;

type AssetCategory = 'font' | 'image' | 'icon' | 'pdf' | 'media';
type AssetScope = 'src/assets' | 'public';

interface AssetCandidate {
  file: string;
  category: AssetCategory;
  scope: AssetScope;
  isMockup: boolean;
  references: string[];
  needles: string[];
}

interface CliOptions {
  json: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  return {
    json: argv.includes('--json')
  };
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

async function listFiles(pattern: string): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob(pattern);

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    if (!isIgnoredPath(file)) {
      files.push(normalize(join(repoRoot, file)));
    }
  }

  return files.sort();
}

function isAssetFile(filePath: string, scope: AssetScope): boolean {
  const ext = extname(filePath).toLowerCase();
  if (
    STATIC_ASSET_EXTENSIONS.includes(
      ext as (typeof STATIC_ASSET_EXTENSIONS)[number]
    )
  ) {
    return true;
  }

  if (
    scope === 'src/assets' &&
    CODE_ICON_EXTENSIONS.includes(ext as (typeof CODE_ICON_EXTENSIONS)[number])
  ) {
    return true;
  }

  return false;
}

function isScanFile(filePath: string): boolean {
  const ext = extname(filePath).toLowerCase();
  return SCAN_EXTENSIONS.includes(ext as (typeof SCAN_EXTENSIONS)[number]);
}

function categorize(filePath: string, scope: AssetScope): AssetCategory | null {
  const ext = extname(filePath).toLowerCase();
  if (FONT_EXTENSIONS.includes(ext as (typeof FONT_EXTENSIONS)[number])) {
    return 'font';
  }
  if (IMAGE_EXTENSIONS.includes(ext as (typeof IMAGE_EXTENSIONS)[number])) {
    return 'image';
  }
  if (VECTOR_EXTENSIONS.includes(ext as (typeof VECTOR_EXTENSIONS)[number])) {
    return 'icon';
  }
  if (PDF_EXTENSIONS.includes(ext as (typeof PDF_EXTENSIONS)[number])) {
    return 'pdf';
  }
  if (MEDIA_EXTENSIONS.includes(ext as (typeof MEDIA_EXTENSIONS)[number])) {
    return 'media';
  }
  if (
    scope === 'src/assets' &&
    CODE_ICON_EXTENSIONS.includes(ext as (typeof CODE_ICON_EXTENSIONS)[number])
  ) {
    return 'icon';
  }
  return null;
}

function detectScope(filePath: string): AssetScope | null {
  const posix = toPosix(relative(repoRoot, filePath));
  if (posix.startsWith('src/assets/')) return 'src/assets';
  if (posix.startsWith('public/')) return 'public';
  return null;
}

function buildPathNeedles(assetFile: string, scope: AssetScope): string[] {
  const fromRepo = toPosix(relative(repoRoot, assetFile));
  const ext = extname(fromRepo);
  const fileNameNoExt = ext
    ? basename(fromRepo, ext)
    : basename(fromRepo);
  const needles: string[] = [];

  if (scope === 'src/assets') {
    const relUnderAssets = fromRepo.slice('src/assets/'.length);
    needles.push(`assets/${relUnderAssets}`);
    if (
      CODE_ICON_EXTENSIONS.includes(
        ext as (typeof CODE_ICON_EXTENSIONS)[number]
      )
    ) {
      const relWithoutExt = relUnderAssets.slice(0, -ext.length);
      needles.push(`assets/${relWithoutExt}`);

      if (fileNameNoExt === 'index') {
        const dirRel = relUnderAssets.slice(
          0,
          relUnderAssets.length - `/index${ext}`.length
        );
        if (dirRel) {
          needles.push(`'@/assets/${dirRel}'`);
          needles.push(`"@/assets/${dirRel}"`);
          needles.push(`\`@/assets/${dirRel}\``);
        }
      }
    }
  } else {
    const relUnderPublic = fromRepo.slice('public/'.length);
    needles.push(`/${relUnderPublic}`);
    needles.push(`"${relUnderPublic}"`);
    needles.push(`'${relUnderPublic}'`);
  }

  return needles;
}

function buildRelativeNeedles(assetFile: string): string[] {
  const ext = extname(assetFile);
  const fileName = basename(assetFile);
  const baseName = ext ? fileName.slice(0, -ext.length) : fileName;

  return [`./${fileName}`, `./${baseName}`];
}

function indexAssetReferences(
  scanFiles: string[],
  assets: AssetCandidate[]
): void {
  const assetsByPathNeedle = new Map<string, AssetCandidate[]>();
  const assetsByDir = new Map<string, AssetCandidate[]>();

  for (const asset of assets) {
    for (const needle of asset.needles) {
      const list = assetsByPathNeedle.get(needle) ?? [];
      list.push(asset);
      assetsByPathNeedle.set(needle, list);
    }

    if (asset.scope === 'src/assets') {
      const dir = normalize(dirname(asset.file));
      const list = assetsByDir.get(dir) ?? [];
      list.push(asset);
      assetsByDir.set(dir, list);
    }
  }

  const allNeedles = [...assetsByPathNeedle.keys()];

  for (const scanFile of scanFiles) {
    let content = '';
    try {
      content = readFileSync(scanFile, 'utf8');
    } catch {
      continue;
    }

    for (const needle of allNeedles) {
      if (content.includes(needle)) {
        const matches = assetsByPathNeedle.get(needle) ?? [];
        for (const asset of matches) {
          if (asset.file === scanFile) continue;
          asset.references.push(scanFile);
        }
      }
    }

    const scanDir = normalize(dirname(scanFile));
    const sameDirAssets = assetsByDir.get(scanDir);
    if (sameDirAssets) {
      for (const asset of sameDirAssets) {
        if (asset.file === scanFile) continue;
        const relativeNeedles = buildRelativeNeedles(asset.file);
        for (const needle of relativeNeedles) {
          if (content.includes(needle)) {
            asset.references.push(scanFile);
            break;
          }
        }
      }
    }
  }

  for (const asset of assets) {
    asset.references = [...new Set(asset.references)].sort();
  }
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function categoryLabel(category: AssetCategory): string {
  switch (category) {
    case 'font':
      return 'fonts';
    case 'image':
      return 'images';
    case 'icon':
      return 'icons';
    case 'pdf':
      return 'PDFs';
    case 'media':
      return 'media';
  }
}

const options = parseCliArgs(process.argv.slice(2));

const allRepoFiles = await listFiles('**/*');
const scanFiles = allRepoFiles.filter(isScanFile);

const assetFiles: { file: string; scope: AssetScope }[] = [];
for (const file of allRepoFiles) {
  const scope = detectScope(file);
  if (!scope) continue;
  if (!isAssetFile(file, scope)) continue;
  assetFiles.push({ file, scope });
}

const assets: AssetCandidate[] = assetFiles.map(({ file, scope }) => {
  const category = categorize(file, scope);
  if (!category) {
    throw new Error(`Could not categorize asset: ${file}`);
  }
  const posix = toPosix(file);
  const isMockup = /\/(waitlist|mockup)/i.test(posix);
  const needles = buildPathNeedles(file, scope);
  return {
    file,
    category,
    scope,
    isMockup,
    references: [],
    needles
  };
});

indexAssetReferences(scanFiles, assets);

const unused = assets
  .filter((asset) => asset.references.length === 0)
  .sort((left, right) => left.file.localeCompare(right.file));

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        totalAssets: assets.length,
        unusedCount: unused.length,
        unused: unused.map((asset) => ({
          file: formatRelative(asset.file),
          category: asset.category,
          scope: asset.scope,
          isMockup: asset.isMockup
        }))
      },
      null,
      2
    )
  );
} else {
  const totalsByCategory = new Map<AssetCategory, number>();
  const unusedByCategory = new Map<AssetCategory, AssetCandidate[]>();

  for (const asset of assets) {
    totalsByCategory.set(
      asset.category,
      (totalsByCategory.get(asset.category) ?? 0) + 1
    );
  }

  for (const asset of unused) {
    const list = unusedByCategory.get(asset.category) ?? [];
    list.push(asset);
    unusedByCategory.set(asset.category, list);
  }

  console.log(
    `Scanned ${assets.length} asset files across ${ASSET_ROOTS.join(', ')}.`
  );
  console.log(
    `Scanned ${scanFiles.length} source files for asset references.`
  );
  console.log(`Unused asset files: ${unused.length}`);

  const orderedCategories: AssetCategory[] = [
    'image',
    'icon',
    'font',
    'pdf',
    'media'
  ];

  for (const category of orderedCategories) {
    const total = totalsByCategory.get(category) ?? 0;
    const list = unusedByCategory.get(category) ?? [];
    if (total === 0) continue;
    console.log(
      `  - ${categoryLabel(category)}: ${list.length} dead / ${total} total`
    );
  }

  const mockupAssets = unused.filter((asset) => asset.isMockup);
  if (mockupAssets.length > 0) {
    console.log(
      `  - waitlist/dashboard mock assets: ${mockupAssets.length} dead`
    );
  }

  if (unused.length === 0) {
    console.log();
    console.log('No unused assets found.');
  } else {
    for (const category of orderedCategories) {
      const list = unusedByCategory.get(category) ?? [];
      if (list.length === 0) continue;
      console.log();
      console.log(`Unused ${categoryLabel(category)}:`);
      for (const asset of list) {
        const tag = asset.isMockup ? ' [mockup]' : '';
        console.log(`- ${formatRelative(asset.file)} [${asset.scope}]${tag}`);
      }
    }
  }
}
