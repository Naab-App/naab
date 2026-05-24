import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { handleError } from '@/lib/errors';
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
  const patientId = options.patientId;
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

  const closeDialog = useCallback(() => {
    setIsOpen(false);
    form.reset({ amount: '' });
  }, [form]);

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

    closeDialog();
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(t('errors.permissionDenied'));
    }
  }, [canRefund, closeDialog, isOpen, permissions.isPermissionsReady, t]);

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

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        setIsOpen(true);

        return;
      }

      closeDialog();
    },
    [closeDialog]
  );

  const onSubmit = form.handleSubmit((values) => {
    const amount = parseRefundBalanceAmount(values.amount);

    closeDialog();
    refundBalanceMutation.mutate(
      {
        patientId,
        body: { amount }
      },
      {
        onSuccess: () => {
          toast.success(
            t('patientDetail.refundBalanceDialog.success', {
              amount: formatCurrency(amount)
            })
          );
        },
        onError: (error) => handleError(error, { forceToast: true })
      }
    );
  });

  return {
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
  };
}

export type RefundBalanceDialogHook = ReturnType<typeof useRefundBalanceDialog>;
