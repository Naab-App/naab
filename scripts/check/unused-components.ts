interface UnusedComponent {
  file: string;
  kind: string;
  deadIncoming: string[];
  nearestLiveAncestors: string[];
}

interface ComponentReport {
  entrypoints?: string[];
  unused?: UnusedComponent[];
}

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/find-unused-components.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0) {
  console.error(
    `find-unused-components.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );
  if (stdout.trim()) {
    console.error(stdout);
  }
  process.exit(proc.exitCode ?? 1);
}

let report: ComponentReport;
try {
  report = JSON.parse(stdout) as ComponentReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-unused-components.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const unused = report.unused ?? [];
const entrypoints = report.entrypoints ?? [];

console.log(`Entrypoints: ${entrypoints.join(', ') || '(none)'}`);
console.log(`Unreachable component files: ${unused.length}`);

if (unused.length === 0) {
  console.log();
  console.log('No unreachable component files found.');
  process.exit(0);
}

console.log();
console.log('Unreachable component files under src/components:');
for (const item of unused) {
  const deadRefs =
    item.deadIncoming.length > 0
      ? ` (${item.deadIncoming.length} dead ref${item.deadIncoming.length === 1 ? '' : 's'})`
      : '';
  console.log(`- ${item.file} [${item.kind}]${deadRefs}`);
}

process.exit(1);
