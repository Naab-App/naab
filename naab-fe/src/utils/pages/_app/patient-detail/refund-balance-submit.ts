import { getErrorMessage } from '@/lib/errors';
import type { RefundBalanceDialogFormSchema } from '@/schemas/pages/_app/patient-detail/refund-balance-dialog';
import { parseRefundBalanceAmount } from '@/schemas/pages/_app/patient-detail/refund-balance-dialog';
import type { TFunction } from 'i18next';
import type { UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';
import { formatCurrency } from '@/utils/common/currency';

interface SubmitRefundBalanceOptions {
  values: RefundBalanceDialogFormSchema;
  availableBalance: number;
  canRefund: boolean;
  patientId: string;
  t: TFunction;
  form: UseFormReturn<RefundBalanceDialogFormSchema>;
  refundBalance: (input: {
    patientId: string;
    body: { amount: number };
  }) => Promise<unknown>;
  onComplete: () => void;
}

export async function submitRefundBalance(
  options: SubmitRefundBalanceOptions
): Promise<void> {
  if (!options.canRefund) {
    options.onComplete();
    toast.error(options.t('errors.permissionDenied'));

    return;
  }

  const amount = parseRefundBalanceAmount(options.values.amount);
  if (amount > options.availableBalance) {
    options.form.setError('amount', {
      type: 'max',
      message: options.t('patientDetail.refundBalanceDialog.validation.max')
    });

    return;
  }

  options.onComplete();
  options.form.reset({ amount: '' });

  try {
    await options.refundBalance({
      patientId: options.patientId,
      body: { amount }
    });
    toast.success(
      options.t('patientDetail.refundBalanceDialog.success', {
        amount: formatCurrency(amount)
      })
    );
  } catch (error) {
    toast.error(getErrorMessage(error));
  }
}
