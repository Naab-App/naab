import type { FileRouteTypes } from '@/routeTree.gen';
import { Link } from '@tanstack/react-router';
import { useAuthTranslatedLinkFooter } from '@/hooks/pages/_auth/auth-link-footer';
import { cn } from '@/utils/common/cn';

interface AuthLinkFooterProps {
  to: FileRouteTypes['fullPaths'];
  linkLabel: string;
  prompt?: string;
  search?: { invitationId?: string };
  className?: string;
}

function AuthLinkFooter(props: AuthLinkFooterProps) {
  return (
    <div className={cn('flex flex-col gap-y-8', props.className)}>
      <p className="flex h-6 items-center justify-center text-center text-sm leading-6 text-text-tertiary">
        {props.prompt ? <>{props.prompt}&nbsp;</> : null}
        <Link
          to={props.to}
          search={props.search}
          className="inline font-medium text-text-primary opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none"
        >
          {props.linkLabel}
        </Link>
      </p>
    </div>
  );
}

interface AuthTranslatedLinkFooterProps extends Pick<
  AuthLinkFooterProps,
  'to' | 'search' | 'className'
> {
  translationPrefix: string;
  promptKey?: string;
  linkLabelKey: string;
}

export function AuthTranslatedLinkFooter(props: AuthTranslatedLinkFooterProps) {
  const authLinkFooter = useAuthTranslatedLinkFooter(props);

  return (
    <AuthLinkFooter
      to={authLinkFooter.to}
      search={authLinkFooter.search}
      className={props.className}
      prompt={authLinkFooter.prompt}
      linkLabel={authLinkFooter.linkLabel}
    />
  );
}
