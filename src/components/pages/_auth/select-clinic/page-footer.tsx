import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button, buttonVariants } from '@/components/ui/button';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';
import { cn } from '@/utils/common/cn';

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
        size="xl"
        className="font-medium"
        disabled={!props.selectClinic.canContinue}
        loading={props.selectClinic.isSwitching}
        onClick={props.selectClinic.handleContinue}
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
  );
}
