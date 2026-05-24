import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { CopyIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { IconButton } from '@/components/ui/icon-button';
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
  const copiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  useEffect(() => () => clearTimeout(copiedTimeoutRef.current), []);

  async function handleCopy(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    const didCopy = await writeClipboardText(props.value);
    if (!didCopy) return;
    toast.success(t('toast.success.copied'));
    setIsCopied(true);
    clearTimeout(copiedTimeoutRef.current);
    copiedTimeoutRef.current = setTimeout(
      () => setIsCopied(false),
      COPY_FEEDBACK_MS
    );
  }

  return (
    <span className={cn('inline-flex items-center gap-1.5', props.className)}>
      <span dir="ltr" className={props.textClassName}>
        {props.value}
      </span>
      <IconButton
        type="button"
        variant={isCopied ? 'success' : 'ghost'}
        size="iconSm"
        icon={CopyIcon}
        iconProps={{ className: 'size-4' }}
        className={cn(
          COPY_CONTROL_TRANSITION_CLASSNAME,
          'shrink-0',
          !isCopied &&
            'text-text-tertiary hover:bg-background-elevated hover:text-text-primary'
        )}
        onClick={handleCopy}
        tooltip={t('common.copy')}
      />
    </span>
  );
}
