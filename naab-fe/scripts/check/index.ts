import { cpus } from 'node:os';
import {
  buildEslintTasks,
  buildI18nTasks,
  buildPrettierTasks,
  buildReportOnlyCheckTasks,
  buildSingleBunCheckTasks,
  buildTscTasks
} from './define-tasks';
import { discoverSourceFiles, splitChunks } from './discover';
import { printBanner, printFinalSummary, printGroupResults } from './reporter';
import { runTask } from './runner';
import {
  REPORT_ONLY_CHECKS,
  SINGLE_BUN_CHECKS,
  type CheckResultGroup
} from './task-groups';
import { writeUnusedExportsCache } from './tools/shared/unused-exports-cache';
import type { Task } from './types';

const mode = process.argv[2] ?? 'check';
const isCheck = mode !== 'fix';
const coreCount = cpus().length;
const workerCount = Math.min(Math.max(Math.floor(coreCount / 3), 2), 6);

const allFiles = await discoverSourceFiles();
const eslintFiles = allFiles.filter((file) => !file.endsWith('.d.ts'));

const eslintChunks = splitChunks(eslintFiles, workerCount);
const prettierChunks = splitChunks(allFiles, workerCount);

const eslintTasks = buildEslintTasks(eslintChunks, isCheck);
const prettierTasks = buildPrettierTasks(prettierChunks, isCheck);
const tscTasks = buildTscTasks(isCheck);
const i18nTasks = buildI18nTasks(isCheck);
const singleBunCheckTasks = buildSingleBunCheckTasks(isCheck);
const reportOnlyCheckTasks = buildReportOnlyCheckTasks(isCheck);

if (isCheck && reportOnlyCheckTasks.length > 0) {
  await writeUnusedExportsCache();
}

const allTasks: Task[] = [
  ...eslintTasks,
  ...prettierTasks,
  ...tscTasks,
  ...i18nTasks,
  ...singleBunCheckTasks,
  ...reportOnlyCheckTasks
];

const checkGroupCounts = new Map<CheckResultGroup, number>();

for (const task of [...singleBunCheckTasks, ...reportOnlyCheckTasks, ...i18nTasks]) {
  if (!task.group) {
    continue;
  }

  const group = task.group as CheckResultGroup;
  checkGroupCounts.set(group, (checkGroupCounts.get(group) ?? 0) + 1);
}

const checkGroups = [...SINGLE_BUN_CHECKS, ...REPORT_ONLY_CHECKS]
  .map((definition) => ({
    name: definition.group,
    count: checkGroupCounts.get(definition.group) ?? 0
  }))
  .concat([
    { name: 'i18n-parity' as const, count: checkGroupCounts.get('i18n-parity') ?? 0 },
    { name: 'i18n-unused' as const, count: checkGroupCounts.get('i18n-unused') ?? 0 }
  ])
  .filter((group) => group.count > 0);

printBanner({
  totalTasks: allTasks.length,
  eslintCount: eslintChunks.length,
  prettierCount: prettierChunks.length,
  isCheck,
  coreCount,
  eslintFileCount: eslintFiles.length,
  totalFileCount: allFiles.length,
  checkGroups
});

const totalStart = performance.now();
const results = await Promise.all(allTasks.map(runTask));
const totalMs = Math.round(performance.now() - totalStart);

const allFailed = printGroupResults(results);
printFinalSummary(results, totalMs, allFailed);

if (allFailed.length > 0) {
  process.exit(1);
}
