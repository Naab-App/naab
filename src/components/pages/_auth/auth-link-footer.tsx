import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';

interface AuthLinkFooterProps {
  to: string;
  linkLabel: string;
  prompt?: string;
  suffix?: string;
  className?: string;
}

function AuthLinkFooter(props: AuthLinkFooterProps) {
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

interface AuthTranslatedLinkFooterProps extends Pick<
  AuthLinkFooterProps,
  'to' | 'className'
> {
  translationPrefix: string;
  promptKey?: string;
  linkLabelKey: string;
  suffixKey?: string;
}

export function AuthTranslatedLinkFooter(props: AuthTranslatedLinkFooterProps) {
  const { t } = useTranslation();
  const {
    translationPrefix,
    promptKey,
    linkLabelKey,
    suffixKey,
    ...footerProps
  } = props;
  const prefixed = (key?: string) =>
    key ? t(`${translationPrefix}.${key}`) : undefined;

  return (
    <AuthLinkFooter
      {...footerProps}
      prompt={prefixed(promptKey)}
      linkLabel={t(`${translationPrefix}.${linkLabelKey}`)}
      suffix={prefixed(suffixKey)}
    />
  );
}
