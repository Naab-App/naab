import { useCallback, useMemo } from 'react';
import { type UseHotkeyOptions, useHotkeys } from '@tanstack/react-hotkeys';
import { useStepsDialog } from '@/components/dialogts/common/steps-dialog/context';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';

interface InvoiceSummaryStepPropsHook {
  paymentDialog: UsePaymentDialogHook;
}

const AMOUNT_SEED_KEYS = [
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '.',
  ','
] as const;

function useInvoiceSummaryStepHotkeys(
  enabled: boolean,
  onAmountKey: (event: KeyboardEvent) => void
) {
  const options = useMemo<UseHotkeyOptions>(
    () => ({
      enabled,
      ignoreInputs: true,
      preventDefault: false,
      stopPropagation: false,
      conflictBehavior: 'allow'
    }),
    [enabled]
  );

  const hotkeys = useMemo(
    () =>
      AMOUNT_SEED_KEYS.map((key) => ({
        hotkey: key,
        callback: onAmountKey
      })),
    [onAmountKey]
  );

  useHotkeys(hotkeys, options);
}

export function useInvoiceSummaryStep(props: InvoiceSummaryStepPropsHook) {
  const { activeStep, goNext, open } = useStepsDialog();

  const hotkeysEnabled =
    open &&
    activeStep === 0 &&
    props.paymentDialog.hasPayableAmount &&
    !props.paymentDialog.isInvoiceLoading &&
    !props.paymentDialog.isUpdatingBillingPatient;

  const onAmountKey = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const didBeginPayment = props.paymentDialog.beginCashPaymentWithSeed(
        event.key
      );
      if (!didBeginPayment) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      goNext();
    },
    [goNext, props.paymentDialog]
  );

  useInvoiceSummaryStepHotkeys(hotkeysEnabled, onAmountKey);

  const handlePayWithCash = useCallback((): boolean => {
    if (!props.paymentDialog.hasPayableAmount) {
      return false;
    }

    props.paymentDialog.selectCashPayment();

    return true;
  }, [props.paymentDialog]);

  return {
    handlePayWithCash
  };
}
