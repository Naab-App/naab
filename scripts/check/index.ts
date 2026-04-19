import { cpus } from 'node:os';
import { discoverSourceFiles, splitChunks } from './discover';
import {
  printBanner,
  printFinalSummary,
  printGroupResults
} from './reporter';
import { runTask } from './runner';
import { buildEmptyFoldersTasks } from './tasks/empty-folders';
import { buildEslintTasks } from './tasks/eslint';
import { buildI18nTasks } from './tasks/i18n';
import { buildPrettierTasks } from './tasks/prettier';
import { buildStructureTasks } from './tasks/structure';
import { buildTscTasks } from './tasks/tsc';
import { buildUnusedAssetsTasks } from './tasks/unused-assets';
import { buildUnusedComponentsTasks } from './tasks/unused-components';
import { buildUnusedDepsTasks } from './tasks/unused-deps';
import { buildUnusedExportsTasks } from './tasks/unused-exports';
import type { Task } from './types';

const coreCount = cpus().length;
const workerCount = Math.min(Math.max(Math.floor(coreCount / 3), 2), 6);

const allFiles = await discoverSourceFiles();
const eslintFiles = allFiles.filter((file) => !file.endsWith('.d.ts'));

const eslintChunks = splitChunks(eslintFiles, workerCount);
const prettierChunks = splitChunks(allFiles, workerCount);

const eslintTasks = buildEslintTasks(eslintChunks);
const prettierTasks = buildPrettierTasks(prettierChunks);
const tscTasks = buildTscTasks();
const structureTasks = buildStructureTasks();
const i18nTasks = buildI18nTasks();
const emptyFoldersTasks = buildEmptyFoldersTasks();
const unusedAssetsTasks = buildUnusedAssetsTasks();
const unusedComponentsTasks = buildUnusedComponentsTasks();
const unusedExportsTasks = buildUnusedExportsTasks();
const unusedDepsTasks = buildUnusedDepsTasks();

const allTasks: Task[] = [
  ...eslintTasks,
  ...prettierTasks,
  ...tscTasks,
  ...structureTasks,
  ...i18nTasks,
  ...emptyFoldersTasks,
  ...unusedAssetsTasks,
  ...unusedComponentsTasks,
  ...unusedExportsTasks,
  ...unusedDepsTasks
];

printBanner({
  totalTasks: allTasks.length,
  eslintCount: eslintChunks.length,
  prettierCount: prettierChunks.length,
  coreCount,
  eslintFileCount: eslintFiles.length,
  totalFileCount: allFiles.length,
  extraGroups: [
    { name: 'tsc', count: tscTasks.length },
    { name: 'structure', count: structureTasks.length },
    { name: 'i18n', count: i18nTasks.length },
    { name: 'empty-folders', count: emptyFoldersTasks.length },
    { name: 'unused-assets', count: unusedAssetsTasks.length },
    { name: 'unused-components', count: unusedComponentsTasks.length },
    { name: 'unused-exports', count: unusedExportsTasks.length },
    { name: 'unused-deps', count: unusedDepsTasks.length }
  ]
});

const totalStart = performance.now();
const results = await Promise.all(allTasks.map(runTask));
const totalMs = Math.round(performance.now() - totalStart);

const allFailed = printGroupResults(results);
printFinalSummary(results, totalMs, allFailed);

if (allFailed.length > 0) {
  process.exit(1);
}
