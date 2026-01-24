import { PlusIcon } from '@phosphor-icons/react';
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
        className="font-medium w-full"
        size="xl"
        disabled={!props.selectClinic.canContinue}
        loading={props.selectClinic.isSwitching}
        onClick={props.selectClinic.handleContinue}
      >
        {t('selectClinic.continueButton')}
      </Button>
      <Button
        type="button"
        variant="link"
        className="font-medium text-muted-foreground"
        size="lg"
        onClick={props.selectClinic.handleCreateClinic}
      >
        {t('switchClinic.modal.createButton')}
      </Button>
    </div>
  );
}
