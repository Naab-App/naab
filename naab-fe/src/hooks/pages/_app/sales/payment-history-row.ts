import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  PaymentHistoryRowProps,
  PaymentHistoryRowState
} from '@/@types/pages/_app/sales/payment-history-row';
import type { PaymentRecord } from '@/@types/pages/_app/sales/payment-record';
import { resolveInvoicePaymentMethodLabel } from '@/utils/pages/_app/sales/invoice-payment-utils';

export type { PaymentHistoryRowProps };

export function usePaymentHistoryRow(props: PaymentHistoryRowProps) {
  const { t, i18n } = useTranslation();
  const handledHighlightIdRef = useRef<string | null>(null);
  const paymentRowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const highlightEnterFrameRef = useRef<number | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);
  const onHighlightHandledRef = useRef(props.onHighlightHandled);
  onHighlightHandledRef.current = props.onHighlightHandled;
  const [activeHighlightedPaymentId, setActiveHighlightedPaymentId] = useState<
    string | undefined
  >();
  const [
    shouldSuppressHighlightedPaymentTransition,
    setShouldSuppressHighlightedPaymentTransition
  ] = useState(false);
  const [highlightVersion, setHighlightVersion] = useState(0);

  useEffect(() => {
    if (!props.highlightedPaymentId) {
      handledHighlightIdRef.current = null;

      return;
    }
    if (handledHighlightIdRef.current === props.highlightedPaymentId) {
      return;
    }

    const targetRow = paymentRowRefs.current.get(props.highlightedPaymentId);
    if (!targetRow) {
      return;
    }

    handledHighlightIdRef.current = props.highlightedPaymentId;
    targetRow.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    });

    if (highlightEnterFrameRef.current !== null) {
      window.cancelAnimationFrame(highlightEnterFrameRef.current);
      highlightEnterFrameRef.current = null;
    }

    setActiveHighlightedPaymentId(props.highlightedPaymentId);
    setShouldSuppressHighlightedPaymentTransition(true);
    highlightEnterFrameRef.current = window.requestAnimationFrame(() => {
      setShouldSuppressHighlightedPaymentTransition(false);
      highlightEnterFrameRef.current = null;
    });
    setHighlightVersion((previous) => previous + 1);
    onHighlightHandledRef.current?.();
  }, [props.highlightedPaymentId, props.payments]);

  useEffect(() => {
    if (!activeHighlightedPaymentId) {
      return;
    }

    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }

    highlightTimeoutRef.current = window.setTimeout(() => {
      setActiveHighlightedPaymentId((current) =>
        current === activeHighlightedPaymentId ? undefined : current
      );
      highlightTimeoutRef.current = null;
    }, 2200);

    return () => {
      if (highlightEnterFrameRef.current !== null) {
        window.cancelAnimationFrame(highlightEnterFrameRef.current);
        highlightEnterFrameRef.current = null;
      }
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
        highlightTimeoutRef.current = null;
      }
    };
  }, [activeHighlightedPaymentId, highlightVersion]);

  const registerPaymentRowRef = useCallback(
    (paymentId: string) => (node: HTMLTableRowElement | null) => {
      if (node) {
        paymentRowRefs.current.set(paymentId, node);
      } else {
        paymentRowRefs.current.delete(paymentId);
      }
    },
    []
  );

  const getPaymentMethodLabel = useCallback(
    (paymentMethod: string) =>
      resolveInvoicePaymentMethodLabel(paymentMethod, t),
    [t]
  );

  const hasActions = props.payments.some(
    (payment) =>
      !payment.isReadOnly &&
      (!!props.onRefund || !!props.onUpdateAmount || !!props.onPreviewReceipt)
  );
  const baseColumnsCount = 5 + (hasActions ? 1 : 0);
  const fillerColSpan = Math.max(1, props.colSpan - baseColumnsCount);

  const getPaymentRowState = useCallback(
    (payment: PaymentRecord): PaymentHistoryRowState => ({
      canPreviewReceipt: !!props.onPreviewReceipt && !payment.isReadOnly,
      canUpdateAmount: !!props.onUpdateAmount && !payment.isReadOnly,
      canRefund: !!props.onRefund && !payment.isReadOnly,
      isHighlighted: activeHighlightedPaymentId === payment.id
    }),
    [
      activeHighlightedPaymentId,
      props.onPreviewReceipt,
      props.onRefund,
      props.onUpdateAmount
    ]
  );

  const emptyStateLabel = props.isLoading
    ? t('common.loading')
    : t('sales.table.paymentHistory.noPayments');

  return {
    t,
    i18n,
    registerPaymentRowRef,
    getPaymentMethodLabel,
    getPaymentRowState,
    hasActions,
    fillerColSpan,
    emptyStateLabel,
    activeHighlightedPaymentId,
    shouldSuppressHighlightedPaymentTransition
  };
}
