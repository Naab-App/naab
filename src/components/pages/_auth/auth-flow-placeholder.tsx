import { AuthPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { Button } from '@/components/ui/button';

interface AuthFlowPlaceholderProps {
  title: string;
  subtitle: string;
  description: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  isPrimaryLoading?: boolean;
}

export function AuthFlowPlaceholder(props: AuthFlowPlaceholderProps) {
  return (
    <AuthPageWrapper>
      <AuthPageHeader
        title={props.title}
        subtitle={props.subtitle}
        variant="stacked"
      />
      <p className="rounded-lg border border-border-default bg-background-base px-4 py-4 text-center text-sm leading-6 text-text-secondary">
        {props.description}
      </p>
      {(props.onPrimaryAction || props.onSecondaryAction) && (
        <div className="flex flex-col gap-y-3">
          {props.onPrimaryAction && props.primaryActionLabel && (
            <Button
              variant="primary"
              size="lgp"
              weight="medium"
              layout="full"
              onClick={props.onPrimaryAction}
              loading={props.isPrimaryLoading}
            >
              {props.primaryActionLabel}
            </Button>
          )}
          {props.onSecondaryAction && props.secondaryActionLabel && (
            <Button
              variant="outline"
              size="lgp"
              weight="medium"
              layout="full"
              onClick={props.onSecondaryAction}
            >
              {props.secondaryActionLabel}
            </Button>
          )}
        </div>
      )}
    </AuthPageWrapper>
  );
}
