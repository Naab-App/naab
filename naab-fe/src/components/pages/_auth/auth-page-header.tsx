import type { ReactNode } from 'react';
import { useAuthTranslatedPageHeader } from '@/hooks/pages/_auth/auth-page-header';
import { cn } from '@/utils/common/cn';

interface AuthPageHeaderProps {
  title: string;
  subtitle: ReactNode;
  variant?: 'inline' | 'stacked';
  subtitleClassName?: string;
}

export function AuthPageHeader(props: AuthPageHeaderProps) {
  if (props.variant === 'stacked') {
    return (
      <div className="mb-2 text-center">
        <p className="text-4xl tracking-tight">{props.title}</p>
        <p className={cn('mt-1 text-xl', props.subtitleClassName)}>
          {props.subtitle}
        </p>
      </div>
    );
  }

  return (
    <p className="mb-2 text-center text-4xl tracking-tight">
      {props.title}
      <br />
      <span className={cn('text-xl', props.subtitleClassName)}>
        {props.subtitle}
      </span>
    </p>
  );
}

interface AuthTranslatedPageHeaderProps extends Omit<
  AuthPageHeaderProps,
  'title' | 'subtitle'
> {
  translationPrefix: string;
}

export function AuthTranslatedPageHeader(props: AuthTranslatedPageHeaderProps) {
  const authPageHeader = useAuthTranslatedPageHeader(props);

  return (
    <AuthPageHeader
      variant={props.variant}
      subtitleClassName={props.subtitleClassName}
      title={authPageHeader.title}
      subtitle={authPageHeader.subtitle}
    />
  );
}
