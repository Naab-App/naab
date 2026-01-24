import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { CreateClinicHook } from '@/hooks/pages/_auth/create-clinic';

interface PageFooterProps {
  createClinic: CreateClinicHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center gap-1.5">
      <Button
        type="submit"
        variant="primary"
        className="font-medium w-full"
        size="xl"
        disabled={!props.createClinic.isValid}
        loading={props.createClinic.isLoading}
      >
        {t('createClinic.form.submitButton')}
      </Button>
      {props.createClinic.canGoToSelectClinic && (
        <Button
          type="button"
          variant="link"
          className="font-medium text-muted-foreground"
          size="lg"
          onClick={props.createClinic.handleGoToSelectClinic}
        >
          {t('createClinic.form.selectExistingClinic')}
        </Button>
      )}
    </div>
  );
}
