import { cn } from '@/utils/common/cn';

function Skeleton(props: React.ComponentProps<'div'>) {
  const { className, ...skeletonProps } = props;

  return (
    <div
      data-slot="skeleton"
      className={cn('bg-accent animate-pulse rounded-md', className)}
      {...skeletonProps}
    />
  );
}

export { Skeleton };
