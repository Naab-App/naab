import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common/cn';

interface TableLoadingOverlayProps {
  isActive: boolean;
  className?: string;
}

export function TableLoadingOverlay(props: TableLoadingOverlayProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        'absolute inset-0 z-10 flex items-center justify-center pointer-events-none [&_*]:pointer-events-none transition-opacity duration-300 ease-out bg-background/40 rounded-xl',
        props.isActive ? 'opacity-100' : 'opacity-0',
        props.className
      )}
      role="status"
      aria-live="polite"
    >
      <LoadingSpinner color="primary" size="xs" removePadding />
      <span className="sr-only">{t('common.tooltips.loading')}</span>
    </div>
  );
}
