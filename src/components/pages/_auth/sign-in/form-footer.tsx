import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

interface FormFooterProps {
  invitationId?: string;
}

export function FormFooter(props: FormFooterProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-y-8">
      <p className="text-center text-sm text-text-tertiary">
        {t('signIn.formFooter.accountPrompt')}&nbsp;
        <Link
          to="/sign-up"
          search={
            props.invitationId
              ? { invitationId: props.invitationId }
              : undefined
          }
          className="text-text-primary font-semibold"
        >
          {t('signIn.formFooter.actionLink')}
        </Link>
        &nbsp;{t('signIn.formFooter.actionSuffix')}
      </p>
    </div>
  );
}
