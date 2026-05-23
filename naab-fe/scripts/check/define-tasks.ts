import { join, resolve } from 'node:path';
import { execPath } from 'node:process';
import { COLORS } from './constants';
import {
  REPORT_ONLY_CHECKS,
  SINGLE_BUN_CHECKS,
  type CheckResultGroup
} from './task-groups';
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
  label: CheckResultGroup,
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

export function buildI18nTasks(isCheck: boolean): Task[] {
  return whenCheck(isCheck, [
    bunToolTask('i18n-parity', 'enforce-i18n.ts', { color: COLORS.yellow }),
    bunToolTask('i18n-unused', 'find-unused-i18n-keys.ts', { color: COLORS.yellow })
  ]);
}

export function buildSingleBunCheckTasks(isCheck: boolean): Task[] {
  return whenCheck(
    isCheck,
    SINGLE_BUN_CHECKS.map((definition) =>
      bunToolTask(definition.group, definition.script, {
        showOutputAlways: definition.showOutputAlways
      })
    )
  );
}

export function buildReportOnlyCheckTasks(isCheck: boolean): Task[] {
  return whenCheck(
    isCheck,
    REPORT_ONLY_CHECKS.map((definition) =>
      bunToolTask(definition.group, definition.script, {
        args: ['--report-only'],
        showOutputAlways: definition.showOutputAlways
      })
    )
  );
}
