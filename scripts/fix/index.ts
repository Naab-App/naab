import { cpus } from 'node:os';
import { discoverSourceFiles, splitChunks } from '../check/discover';
import {
  printBanner,
  printFinalSummary,
  printGroupResults
} from '../check/reporter';
import { runTask } from '../check/runner';
import type { Task, TaskResult } from '../check/types';
import { buildEmptyFoldersFixTasks } from './tasks/empty-folders';
import { buildEslintFixTasks } from './tasks/eslint';
import { buildI18nFixTasks } from './tasks/i18n';
import { buildPrettierFixTasks } from './tasks/prettier';

const coreCount = cpus().length;
const workerCount = Math.min(Math.max(Math.floor(coreCount / 3), 2), 6);

const allFiles = await discoverSourceFiles();
const eslintFiles = allFiles.filter((file) => !file.endsWith('.d.ts'));

const eslintChunks = splitChunks(eslintFiles, workerCount);
const prettierChunks = splitChunks(allFiles, workerCount);

const eslintTasks = buildEslintFixTasks(eslintChunks);
const prettierTasks = buildPrettierFixTasks(prettierChunks);
const i18nTasks = buildI18nFixTasks();
const emptyFoldersTasks = buildEmptyFoldersFixTasks();

// Phase 1: ESLint (mutates source) + JSON / filesystem cleanups (no source overlap)
const phase1Tasks: Task[] = [
  ...eslintTasks,
  ...i18nTasks,
  ...emptyFoldersTasks
];

// Phase 2: Prettier formatting runs only after ESLint --fix has settled,
// so prettier sees the post-ESLint source and there's no read/write race
// over the same source files.
const phase2Tasks: Task[] = [...prettierTasks];

const totalTasks = phase1Tasks.length + phase2Tasks.length;

printBanner({
  totalTasks,
  eslintCount: eslintChunks.length,
  prettierCount: prettierChunks.length,
  coreCount,
  eslintFileCount: eslintFiles.length,
  totalFileCount: allFiles.length,
  extraGroups: [
    { name: 'i18n-unused', count: i18nTasks.length },
    { name: 'empty-folders', count: emptyFoldersTasks.length }
  ],
  title: 'Fixing'
});

const totalStart = performance.now();

const phase1Results = await Promise.all(phase1Tasks.map(runTask));
const phase2Results = await Promise.all(phase2Tasks.map(runTask));

const results: TaskResult[] = [...phase1Results, ...phase2Results];
const totalMs = Math.round(performance.now() - totalStart);

const allFailed = printGroupResults(results);
printFinalSummary(results, totalMs, allFailed, {
  successLabel: 'All fixes applied'
});

if (allFailed.length > 0) {
  process.exit(1);
}
