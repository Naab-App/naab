import { CopyIcon } from '@phosphor-icons/react';

import { useToast } from '@/hooks/common/use-toast';
import { cn } from '@/utils/common';

interface CopyableTextProps {
  value: string;
  className?: string;
  textClassName?: string;
}

export function CopyableText(props: CopyableTextProps) {
  const toast = useToast();
  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(props.value);
    toast.success('copied');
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
        className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-background-elevated"
      >
        <CopyIcon className="size-3.5 text-text-tertiary hover:text-text-primary" />
      </button>
    </span>
  );
}
