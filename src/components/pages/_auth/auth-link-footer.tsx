import { Link } from '@tanstack/react-router';
import { cn } from '@/utils/common/cn';

interface AuthLinkFooterProps {
  to: string;
  linkLabel: string;
  prompt?: string;
  suffix?: string;
  className?: string;
}

export function AuthLinkFooter(props: AuthLinkFooterProps) {
  return (
    <div className={cn('flex flex-col gap-y-8', props.className)}>
      <p className="text-center text-sm text-text-tertiary">
        {props.prompt ? <>{props.prompt}&nbsp;</> : null}
        <Link
          to={props.to}
          className="inline font-semibold text-text-primary underline-offset-2 transition-colors hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {props.linkLabel}
        </Link>
        {props.suffix ? <>&nbsp;{props.suffix}</> : null}
      </p>
    </div>
  );
}
