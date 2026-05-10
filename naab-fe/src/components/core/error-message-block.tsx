import { ErrorMessageActions } from '@/components/core/error-message-actions';
import { cn } from '@/utils/common/cn';
import { getTextDirection } from '@/utils/common/text-direction';

interface ErrorMessageBlockProps {
  className?: string;
  contentClassName?: string;
  message: string;
}

export function ErrorMessageBlock(props: ErrorMessageBlockProps) {
  return (
    <div
      dir={getTextDirection(props.message)}
      className={cn(
        'relative w-full min-w-0 bg-background-surface p-3 pe-20',
        props.className
      )}
    >
      <ErrorMessageActions message={props.message} />
      <p
        className={cn(
          'm-0 text-start font-mono text-xs whitespace-pre-wrap wrap-break-word',
          props.contentClassName
        )}
      >
        {props.message}
      </p>
    </div>
  );
}
