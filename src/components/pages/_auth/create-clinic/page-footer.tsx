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
        layout="full"
        weight="medium"
        size="xl"
        disabled={!props.createClinic.isValid}
        loading={props.createClinic.isLoading}
      >
        {t('createClinic.form.submitButton')}
      </Button>
      {props.createClinic.canGoToSelectClinic && (
        <div className="flex h-6 w-full items-center justify-center">
          <Button
            type="button"
            variant="link"
            weight="medium"
            className="h-6 min-h-6 max-h-6 py-0 text-sm leading-6 text-muted-foreground opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 hover:no-underline focus-visible:no-underline"
            size="lg"
            onClick={props.createClinic.handleGoToSelectClinic}
          >
            {t('createClinic.form.selectExistingClinic')}
          </Button>
        </div>
      )}
    </div>
  );
}
