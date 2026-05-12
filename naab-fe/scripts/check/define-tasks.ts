/**
 * Build command lists for the parallel `bun run check` runner. Each `Task` is a
 * subprocess; implementations live in `tools/` (or `node_modules` for eslint
 * / prettier / tsc).
 */
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execPath } from 'node:process';
import { COLORS } from './constants';
import type { Task } from './types';

function findNodeModulesDir(startDir = resolve('.')) {
  let dir = startDir;

  while (true) {
    const candidate = join(dir, 'node_modules');
    if (existsSync(candidate)) {
      return candidate;
    }

    const parent = dirname(dir);
    if (parent === dir) {
      return candidate;
    }

    dir = parent;
  }
}

const NODE_MODULES_DIR = findNodeModulesDir();
const ESLINT_BIN = join(NODE_MODULES_DIR, 'eslint/bin/eslint.js');
const PRETTIER_BIN = join(NODE_MODULES_DIR, 'prettier/bin/prettier.cjs');
const ESLINT_CACHE_DIR = join(NODE_MODULES_DIR, '.cache/eslint');

export function buildEslintTasks(chunks: string[][], isCheck: boolean): Task[] {
  return chunks.map((chunk, index) => ({
    label: `eslint [${index + 1}/${chunks.length}]`,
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
    label: `prettier [${index + 1}/${chunks.length}]`,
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
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'tsc',
      cmd: ['tsc', '--noEmit'],
      color: COLORS.green,
      group: 'tsc'
    }
  ];
}

export function buildStructureTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'structure',
      cmd: ['bun', 'run', 'scripts/check/tools/enforce-structure.ts'],
      color: COLORS.cyan,
      group: 'structure'
    }
  ];
}

export function buildDialogStructureTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'dialog-structure',
      cmd: ['bun', 'run', 'scripts/check/tools/enforce-dialog-structure.ts'],
      color: COLORS.cyan,
      group: 'dialog-structure'
    }
  ];
}

export function buildI18nTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'i18n-parity',
      cmd: ['bun', 'run', 'scripts/check/tools/enforce-i18n.ts'],
      color: COLORS.yellow,
      group: 'i18n-parity'
    },
    {
      label: 'i18n-unused',
      cmd: ['bun', 'run', 'scripts/check/tools/find-unused-i18n-keys.ts'],
      color: COLORS.yellow,
      group: 'i18n-unused'
    }
  ];
}

export function buildEmptyFoldersTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'empty-folders',
      cmd: ['bun', 'run', 'scripts/check/tools/empty-folders.ts'],
      color: COLORS.cyan,
      group: 'empty-folders'
    }
  ];
}

export function buildSingleFileComponentFolderTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'single-file-component-folders',
      cmd: [
        'bun',
        'run',
        'scripts/check/tools/single-file-component-folders.ts'
      ],
      color: COLORS.cyan,
      group: 'single-file-component-folders'
    }
  ];
}

export function buildUnusedAssetsTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'unused-assets',
      cmd: [
        'bun',
        'run',
        'scripts/check/tools/unused-assets.ts',
        '--report-only'
      ],
      color: COLORS.cyan,
      group: 'unused-assets'
    }
  ];
}

export function buildUnusedComponentsTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'unused-components',
      cmd: [
        'bun',
        'run',
        'scripts/check/tools/unused-components.ts',
        '--report-only'
      ],
      color: COLORS.cyan,
      group: 'unused-components',
      showOutputAlways: true
    }
  ];
}

export function buildComponentPlacementTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'component-placement',
      cmd: ['bun', 'run', 'scripts/check/tools/component-placement.ts'],
      color: COLORS.cyan,
      group: 'component-placement',
      showOutputAlways: true
    }
  ];
}

export function buildBarrelExportTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'barrel-exports',
      cmd: [
        'bun',
        'run',
        'scripts/check/tools/barrel-exports.ts',
        '--report-only'
      ],
      color: COLORS.cyan,
      group: 'barrel-exports'
    }
  ];
}

export function buildFileSizeComplexityTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'file-size-complexity',
      cmd: [
        'bun',
        'run',
        'scripts/check/tools/file-size-complexity.ts',
        '--report-only'
      ],
      color: COLORS.cyan,
      group: 'file-size-complexity'
    }
  ];
}

export function buildClassNameCompositionTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'class-name-composition',
      cmd: [
        'bun',
        'run',
        'scripts/check/tools/class-name-composition.ts',
        '--report-only'
      ],
      color: COLORS.cyan,
      group: 'class-name-composition',
      showOutputAlways: true
    }
  ];
}
