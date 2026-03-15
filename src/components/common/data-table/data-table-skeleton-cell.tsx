import type { TableSkeletonConfig } from '@/@types/common/tanstack-table';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/utils/common/cn';

interface DataTableSkeletonCellProps {
  skeleton?: TableSkeletonConfig;
  align?: 'start' | 'center' | 'end';
}

const DEFAULT_WIDTHS: Record<TableSkeletonConfig['variant'], string[]> = {
  text: ['68%'],
  stacked: ['72%', '46%'],
  'avatar-text': ['72%', '42%'],
  badge: ['5.5rem'],
  number: ['3.25rem'],
  currency: ['4.75rem'],
  swatch: ['1.25rem'],
  'icon-actions': ['1.9rem', '1.9rem', '1.9rem']
};

function getAlignmentClasses(align: DataTableSkeletonCellProps['align']) {
  if (align === 'center') {
    return 'items-center';
  }
  if (align === 'end') {
    return 'items-end';
  }

  return 'items-start';
}

function getRowJustifyClass(align: DataTableSkeletonCellProps['align']) {
  if (align === 'center') {
    return 'justify-center';
  }
  if (align === 'end') {
    return 'justify-end';
  }

  return 'justify-start';
}

export function DataTableSkeletonCell(props: DataTableSkeletonCellProps) {
  const skeleton = props.skeleton ?? { variant: 'text' };
  const widths = skeleton.widths ?? DEFAULT_WIDTHS[skeleton.variant];

  if (skeleton.variant === 'avatar-text') {
    return (
      <div className="flex items-center gap-3 min-w-0">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className="h-4 rounded-md" style={{ width: widths[0] }} />
          <Skeleton className="h-3 rounded-md" style={{ width: widths[1] }} />
        </div>
      </div>
    );
  }

  if (skeleton.variant === 'stacked') {
    return (
      <div className={cn('flex min-w-0 flex-col gap-1.5', getAlignmentClasses(props.align))}>
        <Skeleton className="h-4 rounded-md" style={{ width: widths[0] }} />
        <Skeleton className="h-3 rounded-md" style={{ width: widths[1] }} />
      </div>
    );
  }

  if (skeleton.variant === 'badge') {
    return (
      <div className={cn('flex', getRowJustifyClass(props.align))}>
        <Skeleton className="h-6 rounded-full" style={{ width: widths[0] }} />
      </div>
    );
  }

  if (skeleton.variant === 'swatch') {
    return (
      <div className={cn('flex', getRowJustifyClass(props.align))}>
        <Skeleton className="size-5 rounded-[0.6rem]" style={{ width: widths[0], height: widths[0] }} />
      </div>
    );
  }

  if (skeleton.variant === 'icon-actions') {
    return (
      <div className={cn('flex items-center gap-1.5', getRowJustifyClass(props.align))}>
        {widths.map((width, index) => (
          <Skeleton
            key={`${skeleton.variant}-${index}`}
            className="h-8 rounded-md"
            style={{ width }}
          />
        ))}
      </div>
    );
  }

  const lineHeight = skeleton.variant === 'text' ? 'h-4' : 'h-4';
  const width = widths[0];

  return (
    <div className={cn('flex', getRowJustifyClass(props.align))}>
      <Skeleton
        className={cn(lineHeight, 'rounded-md')}
        style={{ width }}
      />
    </div>
  );
}
