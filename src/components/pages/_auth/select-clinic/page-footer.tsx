import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { SelectClinicHook } from '@/hooks/pages/_auth';

interface PageFooterProps {
  selectClinic: SelectClinicHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();
  return (
    <div className="flex justify-center gap-x-2 -mt-2">
      <Button
        variant="primary"
        className="flex w-full h-10 font-medium"
        size="xl"
        type="submit"
        disabled={!props.selectClinic.form.formState.isValid}
      >
        {t('selectClinic.pageFooter.continueButton')}
      </Button>
    </div>
  );
}
