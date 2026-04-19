interface UnusedAsset {
  file: string;
  category: string;
  scope: string;
  isMockup: boolean;
}

interface AssetReport {
  totalAssets?: number;
  unusedCount?: number;
  unused?: UnusedAsset[];
}

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/find-unused-assets.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0) {
  console.error(
    `find-unused-assets.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );
  if (stdout.trim()) {
    console.error(stdout);
  }
  process.exit(proc.exitCode ?? 1);
}

let report: AssetReport;
try {
  report = JSON.parse(stdout) as AssetReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-unused-assets.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const unused = report.unused ?? [];
const totalAssets = report.totalAssets ?? 0;

console.log(`Scanned ${totalAssets} asset files.`);
console.log(`Unused assets: ${unused.length}`);

if (unused.length === 0) {
  console.log();
  console.log('No unused assets found.');
  process.exit(0);
}

console.log();
console.log('Unused assets:');
for (const item of unused) {
  const tag = item.isMockup ? ' [mockup]' : '';
  console.log(`- ${item.file} [${item.scope}/${item.category}]${tag}`);
}

process.exit(1);
