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
import { buildUnusedExportsTasks } from './tasks/unused-exports';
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
const structureTasks = buildStructureTasks(isCheck);
const i18nTasks = buildI18nTasks(isCheck);
const emptyFoldersTasks = buildEmptyFoldersTasks(isCheck);
const unusedAssetsTasks = buildUnusedAssetsTasks(isCheck);
const unusedComponentsTasks = buildUnusedComponentsTasks(isCheck);
const unusedExportsTasks = buildUnusedExportsTasks(isCheck);

const allTasks: Task[] = [
  ...eslintTasks,
  ...prettierTasks,
  ...tscTasks,
  ...structureTasks,
  ...i18nTasks,
  ...emptyFoldersTasks,
  ...unusedAssetsTasks,
  ...unusedComponentsTasks,
  ...unusedExportsTasks
];

printBanner({
  totalTasks: allTasks.length,
  eslintCount: eslintChunks.length,
  prettierCount: prettierChunks.length,
  isCheck,
  coreCount,
  eslintFileCount: eslintFiles.length,
  totalFileCount: allFiles.length,
  checkGroups: [
    { name: 'tsc', count: tscTasks.length },
    { name: 'structure', count: structureTasks.length },
    { name: 'i18n', count: i18nTasks.length },
    { name: 'empty-folders', count: emptyFoldersTasks.length },
    { name: 'unused-assets', count: unusedAssetsTasks.length },
    { name: 'unused-components', count: unusedComponentsTasks.length },
    { name: 'unused-exports', count: unusedExportsTasks.length }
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
