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
  'single-file-component-folders',
  'unused-assets',
  'unused-components',
  'unused-exports',
  'unused-utils',
  'unused-constants',
  'unused-schemas',
  'unused-stores',
  'unused-lib',
  'unused-types',
  'unused-hooks',
  'unused-route-warmup',
  'unused-dialogs',
  'unused-permissions',
  'unused-pages',
  'unused-routes',
  'component-placement',
  'barrel-exports',
  'file-size-complexity',
  'class-name-composition',
  'unused-exports'
] as const;

const GROUP_COLORS: Record<string, string> = {
  eslint: COLORS.cyan,
  prettier: COLORS.yellow,
  tsc: COLORS.green,
  structure: COLORS.cyan,
  'i18n-parity': COLORS.yellow,
  'i18n-unused': COLORS.yellow,
  'empty-folders': COLORS.cyan,
  'single-file-component-folders': COLORS.cyan,
  'unused-assets': COLORS.cyan,
  'unused-components': COLORS.cyan,
  'unused-exports': COLORS.cyan,
  'unused-utils': COLORS.cyan,
  'unused-constants': COLORS.cyan,
  'unused-schemas': COLORS.cyan,
  'unused-stores': COLORS.cyan,
  'unused-lib': COLORS.cyan,
  'unused-types': COLORS.cyan,
  'unused-hooks': COLORS.cyan,
  'unused-route-warmup': COLORS.cyan,
  'unused-dialogs': COLORS.cyan,
  'unused-permissions': COLORS.cyan,
  'unused-pages': COLORS.cyan,
  'unused-routes': COLORS.cyan,
  'component-placement': COLORS.cyan,
  'barrel-exports': COLORS.cyan,
  'file-size-complexity': COLORS.cyan,
  'class-name-composition': COLORS.cyan
};

export interface CheckGroupStat {
  name: string;
  count: number;
}

export interface BannerStats {
  totalTasks: number;
  eslintCount: number;
  prettierCount: number;
  isCheck: boolean;
  coreCount: number;
  eslintFileCount: number;
  totalFileCount: number;
  checkGroups: CheckGroupStat[];
}

export function printBanner(stats: BannerStats): void {
  const checkExtras =
    stats.isCheck && stats.checkGroups.length > 0
      ? stats.checkGroups
          .filter((group) => group.count > 0)
          .map((group) => ` + ${group.count} ${group.name}`)
          .join('')
      : '';

  console.warn(
    `\n${COLORS.bold}Running ${stats.totalTasks} processes in parallel${COLORS.reset} ${COLORS.dim}(${stats.eslintCount} eslint + ${stats.prettierCount} prettier${checkExtras}, ${stats.coreCount} cores, ${stats.eslintFileCount} lint / ${stats.totalFileCount} format)${COLORS.reset}\n`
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

    const groupOutputs = groupResults.filter(
      (result) => result.exitCode !== 0 || result.showOutputAlways
    );

    if (groupOutputs.length > 0) {
      printGroupErrors(groupOutputs);
    }

    allFailed.push(...groupFailed);
  }

  return allFailed;
}

export function printFinalSummary(
  results: TaskResult[],
  totalMs: number,
  allFailed: TaskResult[]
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

  console.warn(
    `\n${COLORS.green}${COLORS.bold}All checks passed${COLORS.reset}`
  );
}

function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
}

function printResult(result: TaskResult, color: string): void {
  const icon =
    result.exitCode === 0 ? `${COLORS.green}OK` : `${COLORS.red}FAIL`;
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
    groupFailed.length === 0 ? `${COLORS.green}OK` : `${COLORS.red}FAIL`;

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
