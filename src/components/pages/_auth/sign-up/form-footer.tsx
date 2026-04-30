import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

interface FormFooterProps {
  invitationId?: string;
}

export function FormFooter(props: FormFooterProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-y-8">
      <p className="flex h-6 items-center justify-center text-center text-sm leading-6 text-text-tertiary">
        {t('signUp.formFooter.accountPrompt')}&nbsp;
        <Link
          to="/sign-in"
          search={
            props.invitationId
              ? { invitationId: props.invitationId }
              : undefined
          }
          className="text-text-primary font-medium opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none"
        >
          {t('signUp.formFooter.actionLink')}
        </Link>
      </p>
    </div>
  );
}
