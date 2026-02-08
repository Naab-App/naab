import { useCallback, useEffect, useRef, useState } from 'react';

import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import {
  Tooltip,
  TooltipPopup,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

const COPIED_FEEDBACK_DURATION = 1500;

interface CopyableTextProps {
  value: string;
  className?: string;
  textClassName?: string;
}

export function CopyableText(props: CopyableTextProps) {
  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      await navigator.clipboard.writeText(props.value);
      toast.success(t('toast.success.copied'));
      setIsCopied(true);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        setIsCopied(false);
      }, COPIED_FEEDBACK_DURATION);
    },
    [props.value, t]
  );

  return (
    <span
      className={cn('inline-flex items-center gap-1.5', props.className)}
    >
      <span dir="ltr" className={props.textClassName}>
        {props.value}
      </span>
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              onClick={handleCopy}
              className={cn(
                'shrink-0 p-1.5 rounded-md transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                isCopied
                  ? 'bg-success/10 text-success'
                  : 'text-text-tertiary hover:bg-background-elevated hover:text-text-primary'
              )}
              aria-label={isCopied ? t('common.copied') : t('common.copy')}
            />
          }
        >
          {isCopied ? (
            <CheckIcon className="size-4" weight="bold" />
          ) : (
            <CopyIcon className="size-4" />
          )}
        </TooltipTrigger>
        <TooltipPopup className="whitespace-nowrap">
          {isCopied ? t('common.copied') : t('common.copy')}
        </TooltipPopup>
      </Tooltip>
    </span>
  );
}
