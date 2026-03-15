import type {
  TableSkeletonConfig,
  TableSkeletonVariant
} from '@/@types/common/tanstack-table';

function createSkeletonPreset(
  variant: TableSkeletonVariant,
  widths?: string[]
): { skeleton: TableSkeletonConfig } {
  return {
    skeleton: {
      variant,
      ...(widths ? { widths } : {})
    }
  };
}

export const DATA_TABLE_SKELETONS = {
  text: (widths?: string[]) => createSkeletonPreset('text', widths),
  stacked: (widths?: string[]) => createSkeletonPreset('stacked', widths),
  avatarText: (widths?: string[]) =>
    createSkeletonPreset('avatar-text', widths),
  badge: (widths?: string[]) => createSkeletonPreset('badge', widths),
  number: (widths?: string[]) => createSkeletonPreset('number', widths),
  currency: (widths?: string[]) => createSkeletonPreset('currency', widths),
  swatch: (widths?: string[]) => createSkeletonPreset('swatch', widths),
  iconActions: (widths?: string[]) =>
    createSkeletonPreset('icon-actions', widths)
} as const;
