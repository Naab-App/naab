import {
  formatCountBreakdown,
  groupCounts,
  pluralize,
  sortCountEntries
} from '../summary';

interface UnusedExport {
  file: string;
  name: string;
  kind: string;
  line: number;
}

interface ExportReport {
  totalFiles?: number;
  totalExports?: number;
  unusedCount?: number;
  byKind?: Record<string, number>;
  unused?: UnusedExport[];
}

const MAX_HOTSPOT_FILES = 12;
const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-unused-exports.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

let report: ExportReport;
try {
  report = JSON.parse(stdout) as ExportReport;
} catch (error) {
  if (proc.exitCode !== 0) {
    console.error(
      `find-unused-exports.ts exited with code ${proc.exitCode ?? 'unknown'}`
    );
  }
  console.error('Failed to parse JSON output from find-unused-exports.ts');
  console.error(error);
  console.error(stdout);
  process.exit(proc.exitCode ?? 1);
}

if (proc.exitCode !== 0 && proc.exitCode !== 1) {
  process.exit(proc.exitCode ?? 1);
}

const unused = report.unused ?? [];
const totalFiles = report.totalFiles ?? 0;
const totalExports = report.totalExports ?? 0;
const byKind = report.byKind
  ? new Map(Object.entries(report.byKind))
  : groupCounts(unused.map((item) => item.kind));
const unusedByFile = new Map<string, UnusedExport[]>();

for (const item of unused) {
  const fileEntries = unusedByFile.get(item.file) ?? [];
  fileEntries.push(item);
  unusedByFile.set(item.file, fileEntries);
}

const hotspotFiles = [...unusedByFile.entries()].sort(
  ([leftFile, leftItems], [rightFile, rightItems]) =>
    rightItems.length - leftItems.length || leftFile.localeCompare(rightFile)
);

console.log(`Scanned ${totalFiles} files | ${totalExports} exports`);
console.log(
  `Unused exports: ${unused.length} across ${unusedByFile.size} ${pluralize(unusedByFile.size, 'file')}`
);

if (unused.length === 0) {
  console.log();
  console.log('No unused exports found.');
  process.exit(0);
}

if (byKind.size > 0) {
  console.log('By kind:');
  for (const [kind, count] of sortCountEntries(byKind.entries())) {
    console.log(`- ${kind}: ${count}`);
  }
}

console.log();
console.log(
  `Hotspot files (${Math.min(hotspotFiles.length, MAX_HOTSPOT_FILES)} of ${hotspotFiles.length}):`
);
for (const [file, items] of hotspotFiles.slice(0, MAX_HOTSPOT_FILES)) {
  console.log(
    `- ${file}: ${items.length} (${formatCountBreakdown(
      groupCounts(items.map((item) => item.kind)).entries()
    )})`
  );
}

if (hotspotFiles.length > MAX_HOTSPOT_FILES) {
  console.log(
    `... ${hotspotFiles.length - MAX_HOTSPOT_FILES} more ${pluralize(
      hotspotFiles.length - MAX_HOTSPOT_FILES,
      'file'
    )} with unused exports`
  );
}

if (verbose) {
  console.log();
  let currentFile: string | null = null;
  for (const item of unused) {
    if (item.file !== currentFile) {
      currentFile = item.file;
      console.log(item.file);
    }
    console.log(`  - ${item.name} [${item.kind}] :${item.line}`);
  }
} else {
  console.log();
  console.log(
    'Run "bun run scripts/check/tools/unused-exports.ts --verbose" for the full symbol list.'
  );
}

if (reportOnly) {
  console.log();
  console.log(
    'Report-only mode: unused exports do not fail the aggregate check.'
  );
  process.exit(0);
}

process.exit(1);
