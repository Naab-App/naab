export const CHECK_RESULT_GROUPS = [
  'eslint',
  'prettier',
  'tsc',
  'structure',
  'dialog-structure',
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
  'class-name-composition'
] as const;

export type CheckResultGroup = (typeof CHECK_RESULT_GROUPS)[number];

export interface ReportOnlyCheckDefinition {
  group: CheckResultGroup;
  script: string;
  showOutputAlways?: boolean;
}

export const REPORT_ONLY_CHECKS: ReportOnlyCheckDefinition[] = [
  { group: 'unused-assets', script: 'unused-assets.ts' },
  { group: 'unused-components', script: 'unused-components.ts', showOutputAlways: true },
  { group: 'unused-exports', script: 'unused-exports.ts', showOutputAlways: true },
  { group: 'unused-utils', script: 'unused-utils.ts', showOutputAlways: true },
  { group: 'unused-constants', script: 'unused-constants.ts', showOutputAlways: true },
  { group: 'unused-schemas', script: 'unused-schemas.ts', showOutputAlways: true },
  { group: 'unused-stores', script: 'unused-stores.ts', showOutputAlways: true },
  { group: 'unused-lib', script: 'unused-lib.ts', showOutputAlways: true },
  { group: 'unused-types', script: 'unused-types.ts', showOutputAlways: true },
  { group: 'unused-hooks', script: 'unused-hooks.ts', showOutputAlways: true },
  {
    group: 'unused-route-warmup',
    script: 'unused-route-warmup.ts',
    showOutputAlways: true
  },
  { group: 'unused-dialogs', script: 'unused-dialogs.ts', showOutputAlways: true },
  {
    group: 'unused-permissions',
    script: 'unused-permissions.ts',
    showOutputAlways: true
  },
  { group: 'unused-pages', script: 'unused-pages.ts', showOutputAlways: true },
  { group: 'unused-routes', script: 'unused-routes.ts', showOutputAlways: true },
  { group: 'barrel-exports', script: 'barrel-exports.ts' },
  { group: 'file-size-complexity', script: 'file-size-complexity.ts' },
  {
    group: 'class-name-composition',
    script: 'class-name-composition.ts',
    showOutputAlways: true
  }
];

export interface SingleBunCheckDefinition {
  group: CheckResultGroup;
  script: string;
  showOutputAlways?: boolean;
}

export const SINGLE_BUN_CHECKS: SingleBunCheckDefinition[] = [
  { group: 'structure', script: 'enforce-structure.ts' },
  { group: 'dialog-structure', script: 'enforce-dialog-structure.ts' },
  { group: 'empty-folders', script: 'empty-folders.ts' },
  {
    group: 'single-file-component-folders',
    script: 'single-file-component-folders.ts'
  },
  {
    group: 'component-placement',
    script: 'component-placement.ts',
    showOutputAlways: true
  }
];
