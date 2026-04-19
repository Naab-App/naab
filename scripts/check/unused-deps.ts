interface UnusedDep {
  name: string;
  version: string;
  scope: 'dependencies' | 'devDependencies';
}

interface DepsReport {
  scannedFiles?: number;
  totalDeclared?: number;
  totalDependencies?: number;
  totalDevDependencies?: number;
  unusedCount?: number;
  unused?: UnusedDep[];
}

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/find-unused-deps.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0) {
  console.error(
    `find-unused-deps.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );
  if (stdout.trim()) {
    console.error(stdout);
  }
  process.exit(proc.exitCode ?? 1);
}

let report: DepsReport;
try {
  report = JSON.parse(stdout) as DepsReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-unused-deps.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const unused = report.unused ?? [];
const scannedFiles = report.scannedFiles ?? 0;
const totalDeclared = report.totalDeclared ?? 0;
const totalDependencies = report.totalDependencies ?? 0;
const totalDevDependencies = report.totalDevDependencies ?? 0;

console.log(
  `Scanned ${scannedFiles} files | ${totalDeclared} declared deps (${totalDependencies} runtime, ${totalDevDependencies} dev)`
);
console.log(`Unused dependencies: ${unused.length}`);

if (unused.length === 0) {
  console.log();
  console.log('No unused dependencies found.');
  process.exit(0);
}

const runtime = unused.filter((dep) => dep.scope === 'dependencies');
const dev = unused.filter((dep) => dep.scope === 'devDependencies');

if (runtime.length > 0) {
  console.log();
  console.log(`== dependencies (${runtime.length}) ==`);
  for (const dep of runtime) {
    console.log(`- ${dep.name}@${dep.version}`);
  }
}

if (dev.length > 0) {
  console.log();
  console.log(`== devDependencies (${dev.length}) ==`);
  for (const dep of dev) {
    console.log(`- ${dep.name}@${dep.version}`);
  }
}

console.log();
console.log(
  'Tip: review carefully before removing — some packages are used implicitly via build pipelines.'
);

process.exit(1);
