import { CopyIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { cn } from '@/utils/common';

interface CopyableTextProps {
  value: string;
  className?: string;
  textClassName?: string;
}

export function CopyableText(props: CopyableTextProps) {
  const { t } = useTranslation();
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(props.value);
    toast.success(t('toast.success.copied'));
  };
  return (
    <span
      className={cn('inline-flex items-center gap-1 group', props.className)}
    >
      <span dir="ltr" className={props.textClassName}>
        {props.value}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="p-0.5 rounded hover:bg-background-elevated cursor-pointer"
      >
        <CopyIcon className="size-3.5 text-text-tertiary hover:text-text-primary" />
      </button>
    </span>
  );
}
