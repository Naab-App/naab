import {
  formatCountBreakdown,
  groupCounts,
  pluralize,
  sortCountEntries
} from '../summary';
import {
  finishChecker,
  loadChildJsonReport,
  parseCheckerArgv
} from './shared/child-json-report';

interface UnusedExport {
  file: string;
  name: string;
  kind: string;
  line: number;
}

interface ExportReport {
  totalFiles?: number;
  totalExports?: number;
  byKind?: Record<string, number>;
  unused?: UnusedExport[];
}

const MAX_HOTSPOT_FILES = 12;
const { verbose, reportOnly } = parseCheckerArgv();
const { report } = await loadChildJsonReport<ExportReport>(
  'scripts/check/tools/find-unused-exports.ts'
);

const unused = report.unused ?? [];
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

console.log(
  `Scanned ${report.totalFiles ?? 0} files | ${report.totalExports ?? 0} exports`
);
console.log(
  `Unused exports: ${unused.length} across ${unusedByFile.size} ${pluralize(unusedByFile.size, 'file')}`
);

if (unused.length === 0) {
  console.log();
  console.log('No unused exports found.');
  finishChecker({ reportOnly, hasIssues: false, reportOnlyLabel: 'unused exports' });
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

finishChecker({ reportOnly, hasIssues: true, reportOnlyLabel: 'unused exports' });
