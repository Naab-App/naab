import { LoadingSpinner } from '@/components/common/loading-spinner';

interface BillingSectionLoadingProps {
  className?: string;
}

export function BillingSectionLoading(props: BillingSectionLoadingProps) {
  return (
    <div className={props.className ?? 'flex items-center justify-center h-48'}>
      <LoadingSpinner size="md" />
    </div>
  );
}
