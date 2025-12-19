import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { CreateClinicHook } from '@/hooks/pages/_auth/create-clinic';

interface PageFooterProps {
  createClinic: CreateClinicHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();

  return (
    <Button
      type="submit"
      variant="primary"
      className="font-medium"
      size="xl"
      disabled={!props.createClinic.isValid}
      loading={props.createClinic.isLoading}
    >
      {t('createClinic.form.submitButton')}
    </Button>
  );
}
