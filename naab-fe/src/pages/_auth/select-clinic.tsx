import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AcceptInvitationDialog } from '@/components/dialogts/pages/_auth/select-clinic/accept-invitation-dialog';
import { AuthTranslatedPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { ClinicList } from '@/components/pages/_auth/select-clinic/clinic-list';
import { Button, buttonVariants } from '@/components/ui/button';
import { useSelectClinic } from '@/hooks/pages/_auth/select-clinic';
import { cn } from '@/utils/common/cn';

export function SelectClinicPage() {
  const { t } = useTranslation();
  const selectClinic = useSelectClinic();

  return (
    <AuthPageWrapper>
      <AuthTranslatedPageHeader
        translationPrefix="selectClinic.pageHeader"
        variant="stacked"
        subtitleClassName="text-text-secondary"
      />
      <ClinicList selectClinic={selectClinic} />
      <div className="flex flex-col items-center gap-1.5">
        <Button
          type="button"
          variant="primary"
          layout="full"
          size="xl"
          className="font-medium"
          disabled={!selectClinic.canContinue}
          loading={selectClinic.isSwitching}
          onClick={selectClinic.handleContinue}
        >
          {t('selectClinic.continueButton')}
        </Button>
        <Link
          to="/create-clinic"
          className={cn(
            buttonVariants({ variant: 'link', size: 'lg' }),
            'text-muted-foreground font-medium'
          )}
        >
          {t('switchClinic.modal.createButton')}
        </Link>
      </div>
      <AcceptInvitationDialog
        acceptInvitationDialog={selectClinic.acceptInvitationDialog}
      />
    </AuthPageWrapper>
  );
}
