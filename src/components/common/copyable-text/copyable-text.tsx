import { useCallback, useEffect, useRef, useState } from 'react';
import { CopyIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { IconButton } from '@/components/ui/icon-button';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import {
  COPY_CONTROL_TRANSITION_CLASSNAME,
  COPY_FEEDBACK_MS
} from '@/constants/common/copy-control';
import { writeClipboardText } from '@/utils/common/clipboard';
import { cn } from '@/utils/common/cn';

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
      const didCopy = await writeClipboardText(props.value);
      if (!didCopy) return;
      toast.success(t('toast.success.copied'));
      setIsCopied(true);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        setIsCopied(false);
      }, COPY_FEEDBACK_MS);
    },
    [props.value, t]
  );

  return (
    <span className={cn('inline-flex items-center gap-1.5', props.className)}>
      <span dir="ltr" className={props.textClassName}>
        {props.value}
      </span>
      <Tooltip>
        <TooltipTrigger
          render={
            <IconButton
              type="button"
              variant={isCopied ? 'success' : 'ghost'}
              size="iconSm"
              icon={CopyIcon}
              iconProps={{ className: 'size-4' }}
              className={cn(
                COPY_CONTROL_TRANSITION_CLASSNAME,
                'shrink-0',
                isCopied && 'border-transparent hover:border-transparent',
                !isCopied &&
                  'text-text-tertiary hover:bg-background-elevated hover:text-text-primary'
              )}
              onClick={handleCopy}
              tooltip={false}
            />
          }
        />
        <TooltipPopup className="whitespace-nowrap">
          {t('common.copy')}
        </TooltipPopup>
      </Tooltip>
    </span>
  );
}
