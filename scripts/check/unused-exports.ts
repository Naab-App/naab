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

const proc = Bun.spawn(
  [
    'bun',
    'run',
    'scripts/find-unused-exports.ts',
    '--json',
    '--exclude-tests'
  ],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0) {
  console.error(
    `find-unused-exports.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );
  if (stdout.trim()) {
    console.error(stdout);
  }
  process.exit(proc.exitCode ?? 1);
}

let report: ExportReport;
try {
  report = JSON.parse(stdout) as ExportReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-unused-exports.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const unused = report.unused ?? [];
const totalFiles = report.totalFiles ?? 0;
const totalExports = report.totalExports ?? 0;

console.log(`Scanned ${totalFiles} files | ${totalExports} exports`);
console.log(`Unused exports: ${unused.length}`);

if (unused.length === 0) {
  console.log();
  console.log('No unused exports found.');
  process.exit(0);
}

if (report.byKind && Object.keys(report.byKind).length > 0) {
  console.log('By kind:');
  for (const [kind, count] of Object.entries(report.byKind)) {
    console.log(`  - ${kind}: ${count}`);
  }
}

console.log();
let currentFile: string | null = null;
for (const item of unused) {
  if (item.file !== currentFile) {
    currentFile = item.file;
    console.log(item.file);
  }
  console.log(`  - ${item.name} [${item.kind}] :${item.line}`);
}

process.exit(1);
