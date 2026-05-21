import { join, resolve } from 'node:path';
import { execPath } from 'node:process';
import { COLORS } from './constants';
import type { Task } from './types';
import { findNodeModulesDir } from './tools/shared/source-entry-patterns';

const NODE_MODULES_DIR = findNodeModulesDir(resolve('.'));
const ESLINT_BIN = join(NODE_MODULES_DIR, 'eslint/bin/eslint.js');
const PRETTIER_BIN = join(NODE_MODULES_DIR, 'prettier/bin/prettier.cjs');
const ESLINT_CACHE_DIR = join(NODE_MODULES_DIR, '.cache/eslint');

function whenCheck(isCheck: boolean, tasks: Task[]): Task[] {
  return isCheck ? tasks : [];
}

function chunkLabel(prefix: string, index: number, total: number) {
  return `${prefix} [${index + 1}/${total}]`;
}

function bunTool(script: string, ...args: string[]): string[] {
  return ['bun', 'run', `scripts/check/tools/${script}`, ...args];
}

function bunToolTask(
  label: string,
  script: string,
  options?: { color?: string; args?: string[]; showOutputAlways?: boolean }
): Task {
  const task: Task = {
    label,
    cmd: bunTool(script, ...(options?.args ?? [])),
    color: options?.color ?? COLORS.cyan,
    group: label
  };

  if (options?.showOutputAlways) {
    task.showOutputAlways = true;
  }

  return task;
}

function buildSingleBunTask(
  isCheck: boolean,
  label: string,
  script: string,
  options?: { color?: string; args?: string[]; showOutputAlways?: boolean }
): Task[] {
  return whenCheck(isCheck, [bunToolTask(label, script, options)]);
}

function buildReportTask(
  isCheck: boolean,
  label: string,
  script: string,
  showOutputAlways = false
): Task[] {
  return buildSingleBunTask(isCheck, label, script, {
    args: ['--report-only'],
    showOutputAlways
  });
}

export function buildEslintTasks(chunks: string[][], isCheck: boolean): Task[] {
  return chunks.map((chunk, index) => ({
    label: chunkLabel('eslint', index, chunks.length),
    cmd: [
      execPath,
      ESLINT_BIN,
      '--cache',
      '--cache-strategy',
      'content',
      '--cache-location',
      join(ESLINT_CACHE_DIR, `.eslintcache.${index}`),
      '--no-warn-ignored',
      ...(isCheck ? [] : ['--fix']),
      ...chunk
    ],
    color: COLORS.cyan,
    group: 'eslint'
  }));
}

export function buildPrettierTasks(
  chunks: string[][],
  isCheck: boolean
): Task[] {
  return chunks.map((chunk, index) => ({
    label: chunkLabel('prettier', index, chunks.length),
    cmd: [
      'bun',
      PRETTIER_BIN,
      isCheck ? '--check' : '--write',
      '--ignore-unknown',
      '--no-error-on-unmatched-pattern',
      ...chunk
    ],
    color: COLORS.yellow,
    group: 'prettier'
  }));
}

export function buildTscTasks(isCheck: boolean): Task[] {
  return whenCheck(isCheck, [
    {
      label: 'tsc',
      cmd: ['tsc', '--noEmit'],
      color: COLORS.green,
      group: 'tsc'
    }
  ]);
}

export const buildStructureTasks = (isCheck: boolean) =>
  buildSingleBunTask(isCheck, 'structure', 'enforce-structure.ts');

export const buildDialogStructureTasks = (isCheck: boolean) =>
  buildSingleBunTask(isCheck, 'dialog-structure', 'enforce-dialog-structure.ts');

export function buildI18nTasks(isCheck: boolean): Task[] {
  return whenCheck(isCheck, [
    bunToolTask('i18n-parity', 'enforce-i18n.ts', { color: COLORS.yellow }),
    bunToolTask('i18n-unused', 'find-unused-i18n-keys.ts', { color: COLORS.yellow })
  ]);
}

export const buildEmptyFoldersTasks = (isCheck: boolean) =>
  buildSingleBunTask(isCheck, 'empty-folders', 'empty-folders.ts');

export const buildSingleFileComponentFolderTasks = (isCheck: boolean) =>
  buildSingleBunTask(
    isCheck,
    'single-file-component-folders',
    'single-file-component-folders.ts'
  );

export const buildUnusedAssetsTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-assets', 'unused-assets.ts');

export const buildUnusedComponentsTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-components', 'unused-components.ts', true);

export const buildComponentPlacementTasks = (isCheck: boolean) =>
  buildSingleBunTask(isCheck, 'component-placement', 'component-placement.ts', {
    showOutputAlways: true
  });

export const buildBarrelExportTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'barrel-exports', 'barrel-exports.ts');

export const buildFileSizeComplexityTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'file-size-complexity', 'file-size-complexity.ts');

export const buildClassNameCompositionTasks = (isCheck: boolean) =>
  buildReportTask(
    isCheck,
    'class-name-composition',
    'class-name-composition.ts',
    true
  );

export const buildUnusedHooksTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-hooks', 'unused-hooks.ts', true);

export const buildUnusedExportsTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-exports', 'unused-exports.ts', true);

export const buildUnusedUtilsTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-utils', 'unused-utils.ts', true);

export const buildUnusedConstantsTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-constants', 'unused-constants.ts', true);

export const buildUnusedSchemasTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-schemas', 'unused-schemas.ts', true);

export const buildUnusedStoresTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-stores', 'unused-stores.ts', true);

export const buildUnusedLibTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-lib', 'unused-lib.ts', true);

export const buildUnusedTypesTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-types', 'unused-types.ts', true);

export const buildUnusedRouteWarmupTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-route-warmup', 'unused-route-warmup.ts', true);

export const buildUnusedDialogsTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-dialogs', 'unused-dialogs.ts', true);

export const buildUnusedPermissionsTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-permissions', 'unused-permissions.ts', true);

export const buildUnusedPagesTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-pages', 'unused-pages.ts', true);

export const buildUnusedRoutesTasks = (isCheck: boolean) =>
  buildReportTask(isCheck, 'unused-routes', 'unused-routes.ts', true);
