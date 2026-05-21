export interface CheckerArgv {
  verbose: boolean;
  reportOnly: boolean;
}

export function parseCheckerArgv(argv: string[] = process.argv): CheckerArgv {
  return {
    verbose: argv.includes('--verbose'),
    reportOnly: argv.includes('--report-only')
  };
}

export async function loadChildJsonReport<T>(
  findScript: string,
  options: { allowExitCode1?: boolean } = {}
): Promise<{ report: T; exitCode: number }> {
  const proc = Bun.spawn(['bun', 'run', findScript, '--json'], {
    stdout: 'pipe',
    stderr: 'inherit'
  });

  const stdout = await new Response(proc.stdout).text();
  await proc.exited;
  const exitCode = proc.exitCode ?? 1;

  let report: T;
  try {
    report = JSON.parse(stdout) as T;
  } catch (error) {
    if (exitCode !== 0) {
      console.error(`${findScript} exited with code ${exitCode}`);
    }
    console.error(`Failed to parse JSON output from ${findScript}`);
    console.error(error);
    console.error(stdout);
    process.exit(exitCode === 0 ? 1 : exitCode);
  }

  const allowExitCode1 = options.allowExitCode1 ?? true;
  if (exitCode !== 0 && !(allowExitCode1 && exitCode === 1)) {
    process.exit(exitCode);
  }

  return { report, exitCode };
}

export function finishChecker(options: {
  reportOnly: boolean;
  hasIssues: boolean;
  reportOnlyLabel: string;
}): never {
  if (options.hasIssues && options.reportOnly) {
    console.log();
    console.log(
      `Report-only mode: ${options.reportOnlyLabel} do not fail the aggregate check.`
    );
  }

  process.exit(options.reportOnly || !options.hasIssues ? 0 : 1);
}

export function printTruncatedList<T>(options: {
  title: string;
  items: T[];
  total: number;
  verbose: boolean;
  maxRows: number;
  formatItem: (item: T) => string;
  verboseHint: string;
}): void {
  if (options.total === 0) {
    return;
  }

  const visible = options.verbose
    ? options.items
    : options.items.slice(0, options.maxRows);

  console.log();
  console.log(
    options.verbose
      ? `${options.title}:`
      : `${options.title} (${visible.length} of ${options.total}):`
  );
  for (const item of visible) {
    console.log(`- ${options.formatItem(item)}`);
  }

  if (!options.verbose && options.total > options.maxRows) {
    console.log(
      `... ${options.total - options.maxRows} more (run with --verbose for full list)`
    );
    console.log(options.verboseHint);
  }
}

export function printSection<T>(options: {
  title: string;
  items: T[];
  total: number;
  verbose: boolean;
  maxRows: number;
  formatItem: (item: T) => string;
  verboseHint: string;
}): void {
  printTruncatedList(options);
}
