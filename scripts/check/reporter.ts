import { COLORS } from './constants';
import type { TaskResult } from './types';

const GROUPS = [
  'eslint',
  'prettier',
  'tsc',
  'structure',
  'i18n-parity',
  'i18n-unused',
  'empty-folders',
  'unused-assets',
  'unused-components',
  'unused-exports',
  'unused-deps'
] as const;

const GROUP_COLORS: Record<string, string> = {
  eslint: COLORS.cyan,
  prettier: COLORS.yellow,
  tsc: COLORS.green,
  structure: COLORS.cyan,
  'i18n-parity': COLORS.yellow,
  'i18n-unused': COLORS.yellow,
  'empty-folders': COLORS.cyan,
  'unused-assets': COLORS.cyan,
  'unused-components': COLORS.cyan,
  'unused-exports': COLORS.cyan,
  'unused-deps': COLORS.cyan
};

export interface CheckGroupStat {
  name: string;
  count: number;
}

export interface BannerStats {
  totalTasks: number;
  eslintCount: number;
  prettierCount: number;
  coreCount: number;
  eslintFileCount: number;
  totalFileCount: number;
  extraGroups: CheckGroupStat[];
  title?: string;
}

export function printBanner(stats: BannerStats): void {
  const extras = stats.extraGroups
    .filter((group) => group.count > 0)
    .map((group) => ` + ${group.count} ${group.name}`)
    .join('');

  const title = stats.title ?? 'Running';

  console.warn(
    `\n${COLORS.bold}${title} ${stats.totalTasks} processes in parallel${COLORS.reset} ${COLORS.dim}(${stats.eslintCount} eslint + ${stats.prettierCount} prettier${extras}, ${stats.coreCount} cores, ${stats.eslintFileCount} lint / ${stats.totalFileCount} format)${COLORS.reset}\n`
  );
}

export function printGroupResults(results: TaskResult[]): TaskResult[] {
  const allFailed: TaskResult[] = [];

  for (const group of GROUPS) {
    const groupResults = results.filter((result) => result.group === group);
    if (groupResults.length === 0) {
      continue;
    }

    const groupFailed = groupResults.filter((result) => result.exitCode !== 0);
    const color = GROUP_COLORS[group];

    if (groupResults.length === 1) {
      printResult(groupResults[0], color);
    } else {
      printAggregatedGroup(group, groupResults, groupFailed, color);
    }

    if (groupFailed.length > 0) {
      printGroupErrors(groupFailed);
    }

    allFailed.push(...groupFailed);
  }

  return allFailed;
}

export interface FinalSummaryOptions {
  successLabel?: string;
}

export function printFinalSummary(
  results: TaskResult[],
  totalMs: number,
  allFailed: TaskResult[],
  options: FinalSummaryOptions = {}
): void {
  const sequentialMs = results.reduce(
    (sum, result) => sum + result.durationMs,
    0
  );
  const savedMs = sequentialMs - totalMs;

  console.warn(
    `\n${COLORS.dim}total: ${formatMs(totalMs)} (saved ${formatMs(savedMs)} vs sequential)${COLORS.reset}`
  );

  if (allFailed.length > 0) {
    const failedGroups = [...new Set(allFailed.map((result) => result.group))];
    console.warn(
      `\n${COLORS.red}${COLORS.bold}Failed:${COLORS.reset} ${failedGroups.join(', ')}`
    );

    return;
  }

  const successLabel = options.successLabel ?? 'All checks passed';
  console.warn(
    `\n${COLORS.green}${COLORS.bold}${successLabel}${COLORS.reset}`
  );
}

function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
}

function printResult(result: TaskResult, color: string): void {
  const icon = result.exitCode === 0 ? `${COLORS.green}✓` : `${COLORS.red}✗`;
  const time = `${COLORS.dim}${formatMs(result.durationMs)}${COLORS.reset}`;
  console.warn(`  ${icon} ${color}${result.label}${COLORS.reset} ${time}`);
}

function printAggregatedGroup(
  group: string,
  groupResults: TaskResult[],
  groupFailed: TaskResult[],
  color: string
): void {
  const groupPassed = groupResults.length - groupFailed.length;
  const maxDuration = Math.max(
    ...groupResults.map((result) => result.durationMs)
  );
  const icon =
    groupFailed.length === 0 ? `${COLORS.green}✓` : `${COLORS.red}✗`;

  console.warn(
    `  ${icon} ${color}${group}${COLORS.reset} ${COLORS.dim}${groupResults.length} workers, wall ${formatMs(maxDuration)} (${groupPassed}/${groupResults.length} passed)${COLORS.reset}`
  );
}

function printGroupErrors(failed: TaskResult[]): void {
  for (const result of failed) {
    const output = (result.stdout + result.stderr).trim();
    if (output) {
      console.warn(output);
    }
  }
  if (failed.length > 0) {
    console.warn();
  }
}
