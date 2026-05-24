import {
  type MouseEvent,
  type ReactNode,
  useCallback,
  useMemo
} from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { parseNumeric } from '@/utils/common/currency';

const PANEL_TRANSITION_MS = 380;
const PANEL_TRANSITION_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';

export interface SidebarTreatmentPlanCardProps {
  title: string;
  children: ReactNode;
  isCollapsed: boolean;
  totalPrice: number | string;
  invoicePaidAmount?: number;
  canViewInvoice: boolean;
  canPayInvoice: boolean;
  invoiceId: string | null;
  invoiceStatus: string | null;
  paymentInvoice?: InvoiceListItem | null;
  canCreateVisit?: boolean;
  onToggleCollapse: () => void;
  onCreateVisit: () => void;
  onPayInvoice?: (invoice: InvoiceListItem) => Promise<void> | void;
  onRequestDelete?: () => void;
  canDelete?: boolean;
  deleteTooltip?: string;
  isHighlighted?: boolean;
  setCardRef?: (element: HTMLDivElement | null) => void;
  t: TFunction;
}

export function useSidebarTreatmentPlanCard(
  props: SidebarTreatmentPlanCardProps
) {
  const { i18n } = useTranslation();
  const cardDir = i18n.dir() as 'rtl' | 'ltr';

  const canPayFooter = useMemo(
    () =>
      props.canPayInvoice &&
      !!props.paymentInvoice &&
      !isOptimisticInvoiceId(props.paymentInvoice.id) &&
      props.invoiceStatus !== 'paid' &&
      parseNumeric(props.totalPrice) > 0,
    [
      props.canPayInvoice,
      props.paymentInvoice,
      props.invoiceStatus,
      props.totalPrice
    ]
  );

  const chevronRotation = useMemo(() => {
    if (!props.isCollapsed) {
      return 90;
    }

    return cardDir === 'rtl' ? 180 : 0;
  }, [props.isCollapsed, cardDir]);

  const panelGridStyle = useMemo(
    () => ({
      transition: `grid-template-rows ${PANEL_TRANSITION_MS}ms ${PANEL_TRANSITION_EASING}`
    }),
    []
  );

  const chevronStyle = useMemo(
    () => ({
      transform: `rotate(${chevronRotation}deg)`
    }),
    [chevronRotation]
  );

  const collapsedPanelProps = props.isCollapsed
    ? ({ inert: true as const } as const)
    : {};

  const deleteTooltip =
    props.deleteTooltip ?? props.t('common.delete');
  const addVisitLabel = props.t('teethDiagram.addNewVisitGhost');
  const payLabel = props.t('teethDiagram.payInvoice');

  const handleHeaderToggle = useCallback(() => {
    props.onToggleCollapse();
  }, [props.onToggleCollapse]);

  const handleRequestDelete = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      props.onRequestDelete?.();
    },
    [props.onRequestDelete]
  );

  const handleCreateVisit = useCallback(() => {
    props.onCreateVisit();
  }, [props.onCreateVisit]);

  const handlePayInvoice = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      if (!props.paymentInvoice) {
        return;
      }
      void props.onPayInvoice?.(props.paymentInvoice);
    },
    [props.onPayInvoice, props.paymentInvoice]
  );

  return {
    cardDir,
    canPayFooter,
    panelGridStyle,
    chevronStyle,
    collapsedPanelProps,
    deleteTooltip,
    addVisitLabel,
    payLabel,
    handleHeaderToggle,
    handleRequestDelete,
    handleCreateVisit,
    handlePayInvoice
  };
}
