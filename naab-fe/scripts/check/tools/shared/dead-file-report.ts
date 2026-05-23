import { pluralize } from '../../summary';
import {
  finishChecker,
  loadChildJsonReport,
  parseCheckerArgv,
  printTruncatedList
} from './child-json-report';

export interface DeadFileEntry {
  file: string;
  deadIncoming: string[];
}

export interface DeadFileJsonReport<T extends DeadFileEntry> {
  totalFiles?: number;
  totalPageFiles?: number;
  usageRootCount?: number;
  usageRoots?: string[];
  unresolvedDynamicImporters?: string[];
  unused?: T[];
}

export interface DeadFileUnusedReportOptions<T extends DeadFileEntry> {
  findScript: string;
  reportOnlyLabel: string;
  noIssuesMessage: string;
  maxReferenceRows?: number;
  maxUnusedRows?: number;
  summarize: (report: DeadFileJsonReport<T>) => void;
  printKindBreakdown?: (items: T[]) => void;
  formatUnusedItem: (item: T) => string;
  unusedListTitle: string;
  verboseHint: string;
}

export async function runDeadFileUnusedReport<T extends DeadFileEntry>(
  options: DeadFileUnusedReportOptions<T>
): Promise<void> {
  const { verbose, reportOnly } = parseCheckerArgv();
  const maxReferenceRows = options.maxReferenceRows ?? 10;
  const maxUnusedRows = options.maxUnusedRows ?? 20;

  const { report } = await loadChildJsonReport<DeadFileJsonReport<T>>(
    options.findScript,
    { allowExitCode1: false }
  );

  const unused = report.unused ?? [];
  const unresolvedDynamicImporters = report.unresolvedDynamicImporters ?? [];
  const withDeadRefs = unused
    .filter((item) => item.deadIncoming.length > 0)
    .sort(
      (left, right) =>
        right.deadIncoming.length - left.deadIncoming.length ||
        left.file.localeCompare(right.file)
    );

  options.summarize(report);

  if (unused.length === 0) {
    console.log();
    console.log(options.noIssuesMessage);
    finishChecker({ reportOnly, hasIssues: false, reportOnlyLabel: options.reportOnlyLabel });
  }

  if (options.printKindBreakdown) {
    options.printKindBreakdown(unused);
  }

  if (withDeadRefs.length > 0) {
    console.log();
    console.log('Most referenced dead files:');
    for (const item of withDeadRefs.slice(0, maxReferenceRows)) {
      console.log(`- ${item.file}: ${item.deadIncoming.length} dead refs`);
    }
  }

  printTruncatedList({
    title: options.unusedListTitle,
    items: unused,
    total: unused.length,
    verbose,
    maxRows: maxUnusedRows,
    formatItem: options.formatUnusedItem,
    verboseHint: options.verboseHint
  });

  if (unresolvedDynamicImporters.length > 0) {
    console.log();
    console.log(
      `Non-literal dynamic import sites observed: ${unresolvedDynamicImporters.length}`
    );
    if (verbose) {
      for (const importer of unresolvedDynamicImporters) {
        console.log(`- ${importer}`);
      }
    }
  }

  finishChecker({
    reportOnly,
    hasIssues: true,
    reportOnlyLabel: options.reportOnlyLabel
  });
}

export function formatDeadRefSuffix(deadIncoming: string[]): string {
  return deadIncoming.length > 0
    ? ` (${deadIncoming.length} dead ${pluralize(deadIncoming.length, 'ref')})`
    : '';
}
