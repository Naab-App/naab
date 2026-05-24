import { CaretRightIcon, TrashIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import {
  SidebarCardFooter,
  SidebarGhostAction,
  sidebarVisitCardRootClass
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card';
import { IconButton } from '@/components/ui/icon-button';
import {
  type SidebarTreatmentPlanCardProps,
  useSidebarTreatmentPlanCard
} from '@/hooks/pages/_app/patient-detail/sidebar-treatment-plan-card';
import { cn } from '@/utils/common/cn';

export type { SidebarTreatmentPlanCardProps };

export function SidebarTreatmentPlanCard(props: SidebarTreatmentPlanCardProps) {
  const sidebarTreatmentPlanCard = useSidebarTreatmentPlanCard(props);

  return (
    <div
      ref={props.setCardRef}
      dir={sidebarTreatmentPlanCard.cardDir}
      className={cn(
        sidebarVisitCardRootClass,
        'overflow-hidden',
        'border border-border-default rounded-2xl transition-colors duration-300 hover:border-border-dark/35',
        props.isHighlighted && 'animate-highlight-pulse'
      )}
    >
      <div className="relative flex w-full items-center gap-1 overflow-hidden px-4 pt-4 pb-3">
        <TruncateText
          as="span"
          className="pointer-events-none min-w-0 flex-1 text-start text-base font-medium leading-6 text-text-primary"
        >
          {props.title}
        </TruncateText>
        <IconButton
          icon={TrashIcon}
          tooltip={sidebarTreatmentPlanCard.deleteTooltip}
          variant="emptyDestructive"
          size="equal"
          className="relative z-[2] size-7 shrink-0"
          iconProps={{ className: 'size-4' }}
          disabled={!props.canDelete}
          onClick={sidebarTreatmentPlanCard.handleRequestDelete}
        />
        <span className="pointer-events-none flex shrink-0 text-text-secondary">
          <span style={sidebarTreatmentPlanCard.chevronStyle}>
            <CaretRightIcon className="size-5" weight="bold" />
          </span>
        </span>
        <button
          type="button"
          className="absolute inset-0 z-[1] cursor-pointer rounded-t-2xl"
          onClick={sidebarTreatmentPlanCard.handleHeaderToggle}
        />
      </div>
      <div
        className={cn(
          'grid overflow-hidden',
          props.isCollapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'
        )}
        style={sidebarTreatmentPlanCard.panelGridStyle}
      >
        <div
          className="min-h-0"
          {...sidebarTreatmentPlanCard.collapsedPanelProps}
        >
          <div className="space-y-3 px-4 pt-1 pb-4">
            {props.children}
            <SidebarGhostAction
              label={sidebarTreatmentPlanCard.addVisitLabel}
              disabled={props.canCreateVisit === false}
              onClick={sidebarTreatmentPlanCard.handleCreateVisit}
            />
          </div>
        </div>
      </div>
      <SidebarCardFooter
        totalPrice={props.totalPrice}
        invoiceId={props.invoiceId}
        invoicePaidAmount={props.invoicePaidAmount}
        canViewInvoiceAmount={props.canViewInvoice}
        canPay={sidebarTreatmentPlanCard.canPayFooter}
        payLabel={sidebarTreatmentPlanCard.payLabel}
        onPayInvoice={sidebarTreatmentPlanCard.handlePayInvoice}
      />
    </div>
  );
}
