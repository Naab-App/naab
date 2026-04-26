import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { AuthTranslatedPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { ClinicNameInput } from '@/components/pages/_auth/create-clinic/clinic-name-input';
import { ProfileCard } from '@/components/pages/_auth/create-clinic/profile-card';
import { Button, buttonVariants } from '@/components/ui/button';
import { useCreateClinic } from '@/hooks/pages/_auth/create-clinic';
import { cn } from '@/utils/common/cn';

export function CreateClinicPage() {
  const { t } = useTranslation();
  const createClinic = useCreateClinic();

  return (
    <AuthPageWrapper>
      <AuthTranslatedPageHeader translationPrefix="createClinic.pageHeader" />
      <ProfileCard createClinic={createClinic} />
      <Form
        form={createClinic.form}
        onSubmit={createClinic.onSubmit}
        className="flex flex-col gap-y-4"
      >
        <ClinicNameInput createClinic={createClinic} />
        <div className="flex flex-col items-center gap-1.5">
          <Button
            type="submit"
            variant="primary"
            layout="full"
            size="xl"
            className="font-medium"
            disabled={!createClinic.isValid}
            loading={createClinic.isLoading}
          >
            {t('createClinic.form.submitButton')}
          </Button>
          {createClinic.canGoToSelectClinic && (
            <Link
              to="/select-clinic"
              className={cn(
                buttonVariants({ variant: 'link', size: 'lg' }),
                'text-muted-foreground font-medium'
              )}
            >
              {t('createClinic.form.selectExistingClinic')}
            </Link>
          )}
        </div>
      </Form>
    </AuthPageWrapper>
  );
}
