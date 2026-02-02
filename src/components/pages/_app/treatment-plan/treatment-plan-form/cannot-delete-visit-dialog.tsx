import { WarningIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper/dialog-wrapper';

interface CannotDeleteVisitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paymentStatus: 'paid' | 'partial';
}

export function CannotDeleteVisitDialog(props: CannotDeleteVisitDialogProps) {
  const { t } = useTranslation();

  const isPaid = props.paymentStatus === 'paid';

  return (
    <DialogWrapper
      open={props.open}
      onOpenChange={props.onOpenChange}
      icon={WarningIcon}
      title={t('treatmentPlanPage.cannotDeletePaidVisit.title')}
      description={
        isPaid
          ? t('treatmentPlanPage.cannotDeletePaidVisit.paidDescription')
          : t('treatmentPlanPage.cannotDeletePaidVisit.partialDescription')
      }
      confirmLabel={t('common.understood')}
      onConfirm={() => props.onOpenChange(false)}
      hideFooter={false}
      maxWidth="md:max-w-[450px]"
    />
  );
}
