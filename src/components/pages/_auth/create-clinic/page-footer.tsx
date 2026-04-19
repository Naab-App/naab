import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button, buttonVariants } from '@/components/ui/button';
import type { CreateClinicHook } from '@/hooks/pages/_auth/create-clinic';
import { cn } from '@/utils/common/cn';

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
        size="xl"
        className="font-medium"
        disabled={!props.createClinic.isValid}
        loading={props.createClinic.isLoading}
      >
        {t('createClinic.form.submitButton')}
      </Button>
      {props.createClinic.canGoToSelectClinic && (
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
  );
}
