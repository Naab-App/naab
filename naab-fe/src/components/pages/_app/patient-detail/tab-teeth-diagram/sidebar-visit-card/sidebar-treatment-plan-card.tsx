import type { ReactNode } from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { CaretRightIcon, TrashIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  SidebarCardFooter,
  SidebarGhostAction,
  sidebarVisitCardRootClass
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';
import { parseNumeric } from '@/utils/common/currency';

const PANEL_TRANSITION_MS = 380;
const PANEL_TRANSITION_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';

interface SidebarTreatmentPlanCardProps {
  title: string;
  children: ReactNode;
  isCollapsed: boolean;
  totalPrice: number | string;
  invoicePaidAmount?: number;
  canViewInvoice: boolean;
  canPayInvoice: boolean;
  treatmentPlanId: string;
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

export function SidebarTreatmentPlanCard(props: SidebarTreatmentPlanCardProps) {
  const { i18n } = useTranslation();
  const cardDir = i18n.dir() as 'rtl' | 'ltr';
  const canResolveInvoiceForPay = !!props.paymentInvoice;
  const canPayTreatmentPlanFooter =
    props.canPayInvoice &&
    canResolveInvoiceForPay &&
    !isOptimisticInvoiceId(props.paymentInvoice?.id) &&
    props.invoiceStatus !== 'paid' &&
    parseNumeric(props.totalPrice) > 0;
  const chevronRotation = props.isCollapsed
    ? cardDir === 'rtl'
      ? 180
      : 0
    : 90;
  const panelGridStyle = {
    transition: `grid-template-rows ${PANEL_TRANSITION_MS}ms ${PANEL_TRANSITION_EASING}`
  };

  return (
    <div
      ref={props.setCardRef}
      dir={cardDir}
      className={cn(
        sidebarVisitCardRootClass,
        'overflow-hidden',
        'border border-border-default rounded-2xl transition-colors duration-300 hover:border-border-dark/35',
        props.isHighlighted && 'animate-highlight-pulse'
      )}
    >
      <div className="relative flex w-full items-center gap-1 px-4 pt-4 pb-3 overflow-hidden">
        <TruncateText
          as="span"
          className="pointer-events-none min-w-0 flex-1 text-start text-base font-medium leading-6 text-text-primary"
        >
          {props.title}
        </TruncateText>
        {props.canDelete && props.onRequestDelete ? (
          <IconButton
            icon={TrashIcon}
            tooltip={props.deleteTooltip ?? props.t('common.delete')}
            variant="emptyDestructive"
            size="equal"
            className="relative z-[2] size-7 shrink-0"
            iconProps={{ className: 'size-4' }}
            onClick={(event) => {
              event.stopPropagation();
              props.onRequestDelete?.();
            }}
          />
        ) : null}
        <span className="pointer-events-none flex shrink-0 text-text-secondary">
          <span
            style={{
              transform: `rotate(${chevronRotation}deg)`
            }}
          >
            <CaretRightIcon className="size-5" weight="bold" />
          </span>
        </span>
        <button
          type="button"
          className="absolute inset-0 z-[1] cursor-pointer rounded-t-2xl"
          onClick={props.onToggleCollapse}
        />
      </div>
      <div
        className={cn(
          'grid overflow-hidden',
          props.isCollapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'
        )}
        style={panelGridStyle}
      >
        <div
          className="min-h-0"
          {...(props.isCollapsed ? { inert: true as const } : {})}
        >
          <div className="space-y-3 px-4 pt-1 pb-4">
            {props.children}
            {props.canCreateVisit !== false ? (
              <SidebarGhostAction
                label={props.t('teethDiagram.addNewVisitGhost')}
                onClick={() => {
                  props.onCreateVisit();
                }}
              />
            ) : null}
          </div>
        </div>
      </div>
      <div>
        <SidebarCardFooter
          totalPrice={props.totalPrice}
          invoiceId={props.invoiceId}
          invoicePaidAmount={props.invoicePaidAmount}
          canViewInvoiceAmount={props.canViewInvoice}
          canPay={canPayTreatmentPlanFooter}
          payLabel={props.t('teethDiagram.payInvoice')}
          onPayInvoice={(event) => {
            event.stopPropagation();
            if (props.paymentInvoice) {
              void props.onPayInvoice?.(props.paymentInvoice);
            }
          }}
        />
      </div>
    </div>
  );
}
