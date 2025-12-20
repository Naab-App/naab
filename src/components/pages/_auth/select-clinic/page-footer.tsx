import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';

interface PageFooterProps {
  selectClinic: SelectClinicHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();

  return (
    <Button
      type="button"
      variant="primary"
      className="font-medium"
      size="xl"
      disabled={!props.selectClinic.canContinue}
      loading={props.selectClinic.isSwitching}
      onClick={props.selectClinic.handleContinue}
    >
      {t('selectClinic.continueButton')}
    </Button>
  );
}

