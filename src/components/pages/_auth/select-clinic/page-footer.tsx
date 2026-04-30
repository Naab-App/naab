import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';

interface PageFooterProps {
  selectClinic: SelectClinicHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center gap-1.5">
      <Button
        type="button"
        variant="primary"
        layout="full"
        weight="medium"
        size="xl"
        disabled={!props.selectClinic.canContinue}
        loading={props.selectClinic.isSwitching}
        onClick={props.selectClinic.handleContinue}
      >
        {t('selectClinic.continueButton')}
      </Button>
      <div className="flex h-6 w-full items-center justify-center">
        <Button
          type="button"
          variant="link"
          weight="medium"
          className="h-6 min-h-6 max-h-6 py-0 text-sm leading-6 text-muted-foreground opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 hover:no-underline focus-visible:no-underline"
          size="lg"
          onClick={props.selectClinic.handleCreateClinic}
        >
          {t('switchClinic.modal.createButton')}
        </Button>
      </div>
    </div>
  );
}
