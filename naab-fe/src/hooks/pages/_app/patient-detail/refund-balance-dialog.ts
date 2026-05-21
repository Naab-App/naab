import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { getErrorMessage } from '@/lib/errors';
import {
  type RefundBalanceDialogFormSchema,
  createRefundBalanceFormSchema,
  parseRefundBalanceAmount
} from '@/schemas/pages/_app/patient-detail/refund-balance-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { INVOICES_REFUND_REQUIREMENT } from '@/constants/core/invoice-requirements';
import { usePermissions } from '@/hooks/common/permissions';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';
import { formatCurrency } from '@/utils/common/currency';

interface RefundBalanceDialogOptions {
  patientId: string;
  availableBalance: number;
}

export function useRefundBalanceDialog(options: RefundBalanceDialogOptions) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const [isOpen, setIsOpen] = useState(false);
  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const permissionCloseToastShownRef = useRef(false);
  const availableBalance = Math.max(0, options.availableBalance);
  const canRefund =
    permissions.isPermissionsReady &&
    permissions.canAccess(INVOICES_REFUND_REQUIREMENT);
  const formSchema = useMemo(
    () => createRefundBalanceFormSchema(t, availableBalance),
    [availableBalance, t]
  );
  const form = useAppForm<RefundBalanceDialogFormSchema>({
    defaultValues: {
      amount: ''
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const refundBalanceMutation = patientsHooks.useRefundPatientBalance();
  const refundBalance = refundBalanceMutation.mutateAsync;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    form.reset({ amount: '' });
    if (!resolveAutoFocus(true)) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      focusAutoFocusTarget(amountInputRef.current, {
        preventScroll: true,
        selection: 'all'
      });
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [form, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      permissionCloseToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady) {
      return;
    }
    if (canRefund) {
      permissionCloseToastShownRef.current = false;

      return;
    }

    setIsOpen(false);
    form.reset({ amount: '' });
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(t('errors.permissionDenied'));
    }
  }, [canRefund, form, isOpen, permissions.isPermissionsReady, t]);

  const openDialog = useCallback(() => {
    if (!canRefund) {
      if (permissions.isPermissionsReady) {
        toast.error(t('errors.permissionDenied'));
      }

      return;
    }
    if (availableBalance <= 0) {
      return;
    }

    setIsOpen(true);
  }, [availableBalance, canRefund, permissions.isPermissionsReady, t]);

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
  }, []);

  const submitHandler = useCallback(
    (values: RefundBalanceDialogFormSchema) => {
      if (!canRefund) {
        setIsOpen(false);
        toast.error(t('errors.permissionDenied'));

        return;
      }

      const amount = parseRefundBalanceAmount(values.amount);
      if (amount > availableBalance) {
        form.setError('amount', {
          type: 'max',
          message: t('patientDetail.refundBalanceDialog.validation.max')
        });

        return;
      }

      setIsOpen(false);
      form.reset({ amount: '' });
      void refundBalance({
        patientId: options.patientId,
        body: { amount }
      })
        .then(() => {
          toast.success(
            t('patientDetail.refundBalanceDialog.success', {
              amount: formatCurrency(amount)
            })
          );
        })
        .catch((error) => {
          toast.error(getErrorMessage(error));
        });
    },
    [availableBalance, canRefund, form, options.patientId, refundBalance, t]
  );

  const onSubmit = useMemo(
    () => form.handleSubmit(submitHandler),
    [form, submitHandler]
  );

  return useMemo(
    () => ({
      isOpen,
      form,
      amountInputRef,
      availableBalance,
      canRefund,
      isSubmitting:
        form.formState.isSubmitting || refundBalanceMutation.isPending,
      openDialog,
      handleOpenChange,
      onSubmit
    }),
    [
      availableBalance,
      canRefund,
      form,
      form.formState.isSubmitting,
      handleOpenChange,
      isOpen,
      onSubmit,
      openDialog,
      refundBalanceMutation.isPending
    ]
  );
}

export type RefundBalanceDialogHook = ReturnType<typeof useRefundBalanceDialog>;
