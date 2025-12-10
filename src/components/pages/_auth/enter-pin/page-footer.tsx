import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { EnterPinHook } from '@/hooks/pages/_auth';

interface PageFooterProps {
  enterPin: EnterPinHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();
  return (
    <div className="flex w-full">
      <Button
        variant="primary"
        size="xl"
        type="submit"
        className="w-full font-medium"
        disabled={
          !props.enterPin.isPinComplete ||
          props.enterPin.form.formState.isSubmitting
        }
      >
        {t('enterPin.pageFooter.continueButton')}
      </Button>
    </div>
  );
}
