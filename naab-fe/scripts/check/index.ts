import { cpus } from 'node:os';
import {
  buildBarrelExportTasks,
  buildClassNameCompositionTasks,
  buildComponentPlacementTasks,
  buildDialogStructureTasks,
  buildEmptyFoldersTasks,
  buildEslintTasks,
  buildFileSizeComplexityTasks,
  buildI18nTasks,
  buildPrettierTasks,
  buildSingleFileComponentFolderTasks,
  buildStructureTasks,
  buildTscTasks,
  buildUnusedAssetsTasks,
  buildUnusedComponentsTasks,
  buildUnusedConstantsTasks,
  buildUnusedDialogsTasks,
  buildUnusedExportsTasks,
  buildUnusedHooksTasks,
  buildUnusedLibTasks,
  buildUnusedPagesTasks,
  buildUnusedPermissionsTasks,
  buildUnusedRouteWarmupTasks,
  buildUnusedRoutesTasks,
  buildUnusedSchemasTasks,
  buildUnusedStoresTasks,
  buildUnusedTypesTasks,
  buildUnusedUtilsTasks
} from './define-tasks';
import { discoverSourceFiles, splitChunks } from './discover';
import { printBanner, printFinalSummary, printGroupResults } from './reporter';
import { runTask } from './runner';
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
const dialogStructureTasks = buildDialogStructureTasks(isCheck);
const i18nTasks = buildI18nTasks(isCheck);
const emptyFoldersTasks = buildEmptyFoldersTasks(isCheck);
const singleFileComponentFolderTasks =
  buildSingleFileComponentFolderTasks(isCheck);
const unusedAssetsTasks = buildUnusedAssetsTasks(isCheck);
const unusedComponentsTasks = buildUnusedComponentsTasks(isCheck);
const unusedExportsTasks = buildUnusedExportsTasks(isCheck);
const unusedUtilsTasks = buildUnusedUtilsTasks(isCheck);
const unusedConstantsTasks = buildUnusedConstantsTasks(isCheck);
const unusedSchemasTasks = buildUnusedSchemasTasks(isCheck);
const unusedStoresTasks = buildUnusedStoresTasks(isCheck);
const unusedLibTasks = buildUnusedLibTasks(isCheck);
const unusedTypesTasks = buildUnusedTypesTasks(isCheck);
const unusedHooksTasks = buildUnusedHooksTasks(isCheck);
const unusedRouteWarmupTasks = buildUnusedRouteWarmupTasks(isCheck);
const unusedDialogsTasks = buildUnusedDialogsTasks(isCheck);
const unusedPermissionsTasks = buildUnusedPermissionsTasks(isCheck);
const unusedPagesTasks = buildUnusedPagesTasks(isCheck);
const unusedRoutesTasks = buildUnusedRoutesTasks(isCheck);
const componentPlacementTasks = buildComponentPlacementTasks(isCheck);
const barrelExportTasks = buildBarrelExportTasks(isCheck);
const fileSizeComplexityTasks = buildFileSizeComplexityTasks(isCheck);
const classNameCompositionTasks = buildClassNameCompositionTasks(isCheck);

const allTasks: Task[] = [
  ...eslintTasks,
  ...prettierTasks,
  ...tscTasks,
  ...structureTasks,
  ...dialogStructureTasks,
  ...i18nTasks,
  ...emptyFoldersTasks,
  ...singleFileComponentFolderTasks,
  ...unusedAssetsTasks,
  ...unusedComponentsTasks,
  ...unusedExportsTasks,
  ...unusedUtilsTasks,
  ...unusedConstantsTasks,
  ...unusedSchemasTasks,
  ...unusedStoresTasks,
  ...unusedLibTasks,
  ...unusedTypesTasks,
  ...unusedHooksTasks,
  ...unusedRouteWarmupTasks,
  ...unusedDialogsTasks,
  ...unusedPermissionsTasks,
  ...unusedPagesTasks,
  ...unusedRoutesTasks,
  ...componentPlacementTasks,
  ...barrelExportTasks,
  ...fileSizeComplexityTasks,
  ...classNameCompositionTasks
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
    { name: 'dialog-structure', count: dialogStructureTasks.length },
    { name: 'i18n', count: i18nTasks.length },
    { name: 'empty-folders', count: emptyFoldersTasks.length },
    {
      name: 'single-file-component-folders',
      count: singleFileComponentFolderTasks.length
    },
    { name: 'unused-assets', count: unusedAssetsTasks.length },
    { name: 'unused-components', count: unusedComponentsTasks.length },
    { name: 'unused-exports', count: unusedExportsTasks.length },
    { name: 'unused-utils', count: unusedUtilsTasks.length },
    { name: 'unused-constants', count: unusedConstantsTasks.length },
    { name: 'unused-schemas', count: unusedSchemasTasks.length },
    { name: 'unused-stores', count: unusedStoresTasks.length },
    { name: 'unused-lib', count: unusedLibTasks.length },
    { name: 'unused-types', count: unusedTypesTasks.length },
    { name: 'unused-hooks', count: unusedHooksTasks.length },
    {
      name: 'unused-route-warmup',
      count: unusedRouteWarmupTasks.length
    },
    { name: 'unused-dialogs', count: unusedDialogsTasks.length },
    { name: 'unused-permissions', count: unusedPermissionsTasks.length },
    { name: 'unused-pages', count: unusedPagesTasks.length },
    { name: 'unused-routes', count: unusedRoutesTasks.length },
    { name: 'component-placement', count: componentPlacementTasks.length },
    { name: 'barrel-exports', count: barrelExportTasks.length },
    { name: 'file-size-complexity', count: fileSizeComplexityTasks.length },
    {
      name: 'class-name-composition',
      count: classNameCompositionTasks.length
    }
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
