import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import pngToIco from 'png-to-ico';
import sharp from 'sharp';

const PUBLIC_DIR = resolve(import.meta.dir, '../public');
const SOURCE_PNG = resolve(PUBLIC_DIR, 'source-icon.png');

const BRAND_NAVY = '#001A3F';
const BRAND_NAVY_RGB = { r: 0, g: 26, b: 63, alpha: 1 } as const;
const BRAND_BLUE = '#4990E2';

type SizeSpec = {
  filename: string;
  size: number;
  flatten?: boolean;
};

const PWA_ICON_SPECS: SizeSpec[] = [
  { filename: 'favicon-32x32.png', size: 32, flatten: true },
  { filename: 'favicon-48x48.png', size: 48, flatten: true },
  { filename: 'apple-touch-icon.png', size: 180, flatten: true },
  { filename: 'pwa-64x64.png', size: 64 },
  { filename: 'pwa-192x192.png', size: 192 },
  { filename: 'pwa-512x512.png', size: 512 }
];

const ICO_SIZES = [16, 32, 48];

async function generatePwaIcons(source: sharp.Sharp): Promise<void> {
  await Promise.all(
    PWA_ICON_SPECS.map(async (spec) => {
      const outputPath = resolve(PUBLIC_DIR, spec.filename);
      const pipeline = source.clone().resize(spec.size, spec.size, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      });

      if (spec.flatten) {
        pipeline.flatten({ background: BRAND_NAVY_RGB });
      }

      await pipeline.png({ compressionLevel: 9, palette: true }).toFile(outputPath);
      process.stdout.write(`  ✓ ${spec.filename} (${spec.size}×${spec.size})\n`);
    })
  );
}

async function generateMaskableIcon(source: sharp.Sharp): Promise<void> {
  const canvasSize = 512;
  const safeContentSize = Math.round(canvasSize * 0.7);
  const offset = Math.round((canvasSize - safeContentSize) / 2);

  const innerLogo = await source
    .clone()
    .resize(safeContentSize, safeContentSize, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .toBuffer();

  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: BRAND_NAVY_RGB
    }
  })
    .composite([{ input: innerLogo, top: offset, left: offset }])
    .png({ compressionLevel: 9, palette: true })
    .toFile(resolve(PUBLIC_DIR, 'maskable-icon-512x512.png'));

  process.stdout.write(`  ✓ maskable-icon-512x512.png (512×512, 70% safe zone)\n`);
}

async function generateFaviconIco(source: sharp.Sharp): Promise<void> {
  const buffers = await Promise.all(
    ICO_SIZES.map((size) =>
      source
        .clone()
        .resize(size, size, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .flatten({ background: BRAND_NAVY_RGB })
        .png()
        .toBuffer()
    )
  );

  const ico = await pngToIco(buffers);
  await writeFile(resolve(PUBLIC_DIR, 'favicon.ico'), ico);
  process.stdout.write(`  ✓ favicon.ico (${ICO_SIZES.join(', ')})\n`);
}

async function generateFaviconSvg(): Promise<void> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-label="Naab">
  <rect width="1024" height="1024" rx="180" fill="${BRAND_NAVY}"/>
  <g transform="translate(144, 308) scale(1.0)" fill="${BRAND_BLUE}">
    <path d="M735.174 361.934V407.17L508.979 260.142H192.28L0 67.8616V22.6261L226.211 169.654H542.91L735.174 361.934Z"/>
    <path d="M350.63 282.768H384.561L294.073 361.935L429.796 384.561L407.17 407.17H124.419"/>
    <path d="M124.419 90.4878L11.3047 19.4757L33.9309 0L101.793 56.557L124.419 90.4878Z"/>
  </g>
</svg>
`;

  await writeFile(resolve(PUBLIC_DIR, 'favicon.svg'), svg, 'utf8');
  process.stdout.write(`  ✓ favicon.svg\n`);
}

async function generateOgImage(source: sharp.Sharp): Promise<void> {
  const width = 1200;
  const height = 630;
  const logoSize = 360;
  const logoBuffer = await source
    .clone()
    .resize(logoSize, logoSize, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .toBuffer();

  const accentSvg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <radialGradient id="glow" cx="22%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#4990E2" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#4990E2" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="${BRAND_NAVY}"/>
      <rect width="${width}" height="${height}" fill="url(#glow)"/>
      <text x="540" y="288" font-family="-apple-system, Segoe UI, Tajawal, sans-serif" font-size="120" font-weight="700" fill="#FFFFFF">Naab</text>
      <text x="540" y="380" font-family="-apple-system, Segoe UI, Tajawal, sans-serif" font-size="38" font-weight="500" fill="#9DB7DC">Dental clinic management</text>
      <text x="540" y="430" font-family="-apple-system, Segoe UI, Tajawal, sans-serif" font-size="32" font-weight="400" fill="#6E89B0">naab-app.com</text>
    </svg>`
  );

  await sharp(accentSvg)
    .composite([
      {
        input: logoBuffer,
        top: Math.round((height - logoSize) / 2),
        left: 110
      }
    ])
    .png({ compressionLevel: 9 })
    .toFile(resolve(PUBLIC_DIR, 'og-image.png'));

  process.stdout.write(`  ✓ og-image.png (${width}×${height})\n`);
}

try {
  process.stdout.write(`Generating PWA assets from ${SOURCE_PNG}\n\n`);

  const sourceMeta = await sharp(SOURCE_PNG).metadata();
  if (!sourceMeta.width || !sourceMeta.height) {
    throw new Error(`Cannot read dimensions of ${SOURCE_PNG}`);
  }
  if (sourceMeta.width < 512 || sourceMeta.height < 512) {
    throw new Error(
      `Source icon must be at least 512×512 (got ${sourceMeta.width}×${sourceMeta.height})`
    );
  }

  const source = sharp(SOURCE_PNG);

  await Promise.all([
    generatePwaIcons(source),
    generateMaskableIcon(source),
    generateFaviconIco(source),
    generateFaviconSvg(),
    generateOgImage(source)
  ]);

  process.stdout.write(`\n✅ All PWA assets generated successfully.\n`);
} catch (error) {
  console.error('❌ Failed to generate PWA assets:', error);
  process.exit(1);
}
