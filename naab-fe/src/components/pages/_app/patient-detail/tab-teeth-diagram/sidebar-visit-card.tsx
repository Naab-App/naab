import { type MouseEvent, memo, useCallback, useMemo } from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { VisitResponse } from '@/lib/convex/data/visits';
import {
  FirstAidKitIcon,
  PlusCircleIcon,
  ReceiptIcon,
  ToothIcon,
  TrashIcon
} from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { BranchPickerPopover } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/branch-picker-popover';
import { DentistPickerPopover } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/dentist-picker-popover';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import {
  formatVisitScheduleLabel,
  useSidebarVisitCard
} from '@/hooks/pages/_app/patient-detail/sidebar-visit-card';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';
import {
  formatCurrency,
  formatCurrencyAmountOnly,
  parseNumeric
} from '@/utils/common/currency';

const visitCardChipClass =
  'flex min-h-0 items-center border-0 bg-visit-card-chip-fill px-2 py-2.5 shadow-none rounded-xl';

const visitCardTallChipClass =
  'flex min-h-0 items-center border-0 bg-visit-card-chip-fill px-2 py-3 shadow-none rounded-xl';

const visitCardCompactChipClass =
  'flex h-[42px] min-h-0 items-center border-0 bg-visit-card-chip-fill px-2 shadow-none rounded-xl';

const visitCardChipStaticContentClass =
  'pointer-events-none min-w-0 w-full gap-1 text-start text-sm leading-4 text-text-primary';

const visitCardCompactChipContentClass =
  'pointer-events-none min-w-0 w-full gap-1 text-start text-[15px] leading-4 text-text-primary';

const visitCardChipStaticClass = cn(
  visitCardChipClass,
  visitCardChipStaticContentClass
);

const visitCardDateTextClass =
  "min-w-0 flex-1 whitespace-normal text-start font-['Tajawal',sans-serif] text-base font-normal leading-6 text-[#0A0A0A] [leading-trim:both] [text-edge:cap]";

const visitCardPickerFullRowContentClass =
  'w-[calc(var(--radix-popover-trigger-width)*2+1.5rem)] max-w-[calc(var(--radix-popover-trigger-width)*2+1.5rem)]';

export const sidebarVisitCardRootClass =
  'group relative w-full rounded-2xl border-solid bg-background-base text-start shadow-none';

const VISIT_BODY_STATIC_STYLE = {
  borderStyle: 'solid',
  borderColor: 'var(--border-default)'
} as const;

const STANDALONE_VISIT_BODY_STYLE = {
  borderWidth: 0,
  paddingInline: 16,
  paddingTop: 16,
  paddingBottom: 0
} as const;

const NESTED_VISIT_BODY_STYLE = {
  paddingInline: 10,
  paddingTop: 10,
  paddingBottom: 10
} as const;

const SELECTED_STANDALONE_BORDER_COLOR =
  'color-mix(in srgb, var(--primary) 75%, var(--border-default))';

interface VisitCardScheduleTextProps {
  visit: VisitResponse;
  locale: string;
  notScheduledLabel: string;
}

function VisitCardScheduleText(props: VisitCardScheduleTextProps) {
  const { t } = useTranslation();
  const label = formatVisitScheduleLabel({
    visit: props.visit,
    locale: props.locale,
    notScheduledLabel: props.notScheduledLabel,
    t
  });

  return (
    <span className={visitCardDateTextClass} dir="auto">
      {label}
    </span>
  );
}

interface SidebarCardFooterProps {
  totalPrice: number | string;
  invoiceId?: string | null;
  invoicePaidAmount?: number | string | null;
  canViewInvoiceAmount?: boolean;
  canPay: boolean;
  payLabel: string;
  onPayInvoice?: (event: MouseEvent<HTMLButtonElement>) => void;
}

export function SidebarCardFooter(props: SidebarCardFooterProps) {
  const total = parseNumeric(props.totalPrice);
  const paid = Math.min(parseNumeric(props.invoicePaidAmount), total);

  return (
    <div className="flex items-center justify-between gap-3 border-t border-border-default px-4 pt-2.5 pb-3">
      <div
        className="flex min-w-0 flex-wrap items-baseline gap-x-0.5 gap-y-0.5 text-base font-medium leading-6 tabular-nums"
        dir="ltr"
      >
        <span translate="no" className="text-text-primary">
          {formatCurrency(total)}
        </span>
        {props.canViewInvoiceAmount !== false ? (
          <>
            <span className="font-normal text-text-secondary">/</span>
            <span translate="no" className="text-success">
              {formatCurrencyAmountOnly(paid)}
            </span>
          </>
        ) : null}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-7 gap-1 rounded-lg border-border-default bg-background-base px-2.5 text-xs font-normal text-text-primary shadow-none"
        onClick={props.onPayInvoice}
        disabled={!props.canPay}
      >
        <ReceiptIcon className="size-3.5 shrink-0" weight="duotone" />
        {props.payLabel}
      </Button>
    </div>
  );
}

interface SidebarGhostActionProps {
  label: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
}

export function SidebarGhostAction(props: SidebarGhostActionProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      layout="full"
      prefixIcon={PlusCircleIcon}
      prefixIconProps={{
        className: 'size-4 shrink-0',
        weight: 'regular'
      }}
      className="h-8 justify-center gap-x-1 px-2 text-center text-sm font-normal text-secondary-foreground shadow-none"
      disabled={props.disabled}
      onClick={(event) => {
        event.stopPropagation();
        props.onClick?.(event);
      }}
    >
      <TruncateText>{props.label}</TruncateText>
    </Button>
  );
}

function SidebarGhostActionPlaceholder() {
  return <div aria-hidden="true" className="h-0" />;
}

interface SidebarVisitCardHeaderProps {
  deleteTooltip: string;
  locale: string;
  notScheduledLabel: string;
  onDelete: () => void;
  visit: VisitResponse;
}

function SidebarVisitCardHeader(props: SidebarVisitCardHeaderProps) {
  const deleteButton = (
    <IconButton
      icon={TrashIcon}
      tooltip={props.deleteTooltip}
      variant="emptyDestructive"
      size="equal"
      className="size-7 shrink-0"
      iconProps={{ className: 'size-4' }}
      onClick={(event) => {
        event.stopPropagation();
        props.onDelete();
      }}
    />
  );

  return (
    <div className="flex min-h-6 items-center justify-between gap-2">
      <VisitCardScheduleText
        visit={props.visit}
        locale={props.locale}
        notScheduledLabel={props.notScheduledLabel}
      />
      {deleteButton}
    </div>
  );
}

interface SidebarVisitCardSummaryProps {
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  isDentistsLoading: boolean;
  isBranchesLoading: boolean;
  sidebarVisitCard: ReturnType<typeof useSidebarVisitCard>;
  t: TFunction;
  visit: VisitResponse;
}

interface SidebarSummaryChipProps {
  icon: typeof ToothIcon | typeof FirstAidKitIcon;
  count: number;
  label: string;
  isTall?: boolean;
  isCompact?: boolean;
}

function SidebarSummaryChip(props: SidebarSummaryChipProps) {
  const Icon = props.icon;
  const chipClass = props.isCompact
    ? cn(visitCardCompactChipClass, visitCardCompactChipContentClass)
    : props.isTall
      ? cn(visitCardTallChipClass, visitCardChipStaticContentClass)
      : visitCardChipStaticClass;

  return (
    <div className={chipClass}>
      <Icon
        size={16}
        weight="duotone"
        className="size-4 shrink-0 text-text-primary"
      />
      <span className="min-w-0 flex-1 text-start">
        <span className="text-text-primary">{props.label}</span>{' '}
        <span
          className="font-medium text-text-primary tabular-nums"
          dir="ltr"
          translate="no"
        >
          ({props.count})
        </span>
      </span>
    </div>
  );
}

function SidebarVisitCardSection(props: { children: React.ReactNode }) {
  return <div>{props.children}</div>;
}

function SidebarVisitCardSummary(props: SidebarVisitCardSummaryProps) {
  const isSingleBranchMode = props.branches.length === 1;
  const isSingleDentistMode = props.dentists.length <= 1;
  const showDentistPicker =
    props.sidebarVisitCard.showDentistPicker && !isSingleDentistMode;
  const showTwoPickerRow = !isSingleBranchMode && showDentistPicker;
  const isTopRowHidden = isSingleBranchMode && !showDentistPicker;
  const useTallSummaryChips = !showDentistPicker && !isTopRowHidden;
  const useCompactSummaryChips = isTopRowHidden;

  return (
    <div className="grid grid-cols-2 gap-1">
      {!isSingleBranchMode && (
        <BranchPickerPopover
          visit={props.visit}
          branches={props.branches}
          currentBranch={props.sidebarVisitCard.currentBranch}
          isLoading={props.isBranchesLoading}
          isOpen={props.sidebarVisitCard.isBranchPopoverOpen}
          onOpenChange={props.sidebarVisitCard.setIsBranchPopoverOpen}
          onSelect={props.sidebarVisitCard.handleBranchSelect}
          t={props.t}
          triggerClassName={cn(
            visitCardChipClass,
            !showDentistPicker && 'col-span-2'
          )}
          contentClassName={
            showTwoPickerRow ? visitCardPickerFullRowContentClass : undefined
          }
          interactionDisabled={
            props.sidebarVisitCard.branchPickerInteractionDisabled
          }
        />
      )}
      {showDentistPicker ? (
        <DentistPickerPopover
          visit={props.visit}
          dentists={props.dentists}
          currentDentist={props.sidebarVisitCard.currentDentist}
          isLoading={props.isDentistsLoading}
          isOpen={props.sidebarVisitCard.isDentistPopoverOpen}
          onOpenChange={props.sidebarVisitCard.setIsDentistPopoverOpen}
          onSelect={props.sidebarVisitCard.handleDentistSelect}
          t={props.t}
          triggerClassName={cn(
            visitCardChipClass,
            isSingleBranchMode && 'col-span-2'
          )}
          contentAlign={showTwoPickerRow ? 'end' : 'start'}
          contentClassName={
            showTwoPickerRow ? visitCardPickerFullRowContentClass : undefined
          }
          interactionDisabled={
            props.sidebarVisitCard.dentistPickerInteractionDisabled
          }
        />
      ) : null}
      <SidebarSummaryChip
        icon={ToothIcon}
        count={props.sidebarVisitCard.treatmentCount}
        label={props.t('teethDiagram.treatmentsChipLabel')}
        isTall={useTallSummaryChips}
        isCompact={useCompactSummaryChips}
      />
      <SidebarSummaryChip
        icon={FirstAidKitIcon}
        count={props.sidebarVisitCard.stockItemCount}
        label={props.t('teethDiagram.equipmentChipLabel')}
        isTall={useTallSummaryChips}
        isCompact={useCompactSummaryChips}
      />
    </div>
  );
}

interface SidebarVisitCardProps {
  visit: VisitResponse;
  isSelected: boolean;
  isLocked: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onPayInvoice?: (invoice: InvoiceListItem) => Promise<void> | void;
  paymentInvoice?: InvoiceListItem | null;
  hasPaymentPermission?: boolean;
  canViewInvoice?: boolean;
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  stockItems: VisitStockItem[];
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  isDentistsLoading: boolean;
  isBranchesLoading: boolean;
  t: TFunction;
  locale: string;
  useVisits?: boolean;
  variant?: 'standalone' | 'nested';
  onAddVisit?: () => void;
  reserveAddVisitSlot?: boolean;
  isAddVisitDisabled?: boolean;
  isNotificationHighlighted?: boolean;
}

export const SidebarVisitCard = memo(function SidebarVisitCard(
  props: SidebarVisitCardProps
) {
  const { visit, isSelected } = props;
  const { i18n } = useTranslation();
  const sidebarVisitCard = useSidebarVisitCard({
    visit: props.visit,
    dentists: props.dentists,
    branches: props.branches,
    stockItems: props.stockItems,
    onUpdateVisit: props.onUpdateVisit,
    onPayInvoice: props.onPayInvoice,
    paymentInvoice: props.paymentInvoice,
    useVisits: props.useVisits
  });
  const variant = props.variant ?? 'standalone';
  const showVisits = props.useVisits ?? true;
  const isNested = variant === 'nested';
  const layoutEnabled = !isNested;
  const showVisitHeader = isNested || showVisits;
  const showAddVisitButton = layoutEnabled && !!props.onAddVisit;
  const showAddVisitSlot =
    layoutEnabled && (showAddVisitButton || props.reserveAddVisitSlot);
  const showFooter = layoutEnabled;
  const canViewInvoice = props.canViewInvoice ?? true;
  const cardDir = i18n.dir() as 'rtl' | 'ltr';
  const visitBodyStyle = isNested
    ? NESTED_VISIT_BODY_STYLE
    : {
        ...VISIT_BODY_STATIC_STYLE,
        ...STANDALONE_VISIT_BODY_STYLE
      };
  const { bindPress } = useMouseImmediatePress();
  const canHandleVisitCardImmediatePress = useCallback(
    (event: React.PointerEvent<Element>) => {
      const interactive =
        event.target instanceof Element
          ? event.target.closest('button, a[href], input, select, textarea')
          : null;

      return !interactive || !event.currentTarget.contains(interactive);
    },
    []
  );
  const selectPress = useMemo(
    () => bindPress(() => props.onSelect(), canHandleVisitCardImmediatePress),
    [bindPress, props.onSelect, canHandleVisitCardImmediatePress]
  );
  const outerShellStyle =
    variant === 'standalone'
      ? {
          borderWidth: 1,
          borderColor: isSelected
            ? SELECTED_STANDALONE_BORDER_COLOR
            : 'var(--border-default)'
        }
      : undefined;

  return (
    <div
      dir={cardDir}
      role="button"
      tabIndex={0}
      onPointerDown={selectPress.onPointerDown}
      onPointerUp={selectPress.onPointerUp}
      onPointerCancel={selectPress.onPointerCancel}
      onClick={selectPress.onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          props.onSelect();
        }
      }}
      style={outerShellStyle}
      className={cn(
        sidebarVisitCardRootClass,
        'cursor-pointer overflow-hidden',
        layoutEnabled && isSelected && 'ring-1 ring-primary/10',
        props.isNotificationHighlighted && 'animate-highlight-pulse',
        isNested && 'border border-border-default text-start',
        isNested &&
          isSelected &&
          'border-[color:color-mix(in_srgb,var(--primary)_75%,var(--border-default))]'
      )}
    >
      <div className={cn('flex flex-col', layoutEnabled && 'gap-2')}>
        <div
          className={cn(
            'flex flex-col gap-2 bg-background-base shadow-none transition-colors duration-300'
          )}
          style={visitBodyStyle}
        >
          {showVisitHeader ? (
            <SidebarVisitCardSection>
              <SidebarVisitCardHeader
                deleteTooltip={props.t('common.delete')}
                locale={props.locale}
                notScheduledLabel={props.t('teethDiagram.notScheduled')}
                onDelete={props.onDelete}
                visit={visit}
              />
            </SidebarVisitCardSection>
          ) : null}
          <SidebarVisitCardSection>
            <SidebarVisitCardSummary
              dentists={props.dentists}
              branches={props.branches}
              isDentistsLoading={props.isDentistsLoading}
              isBranchesLoading={props.isBranchesLoading}
              sidebarVisitCard={sidebarVisitCard}
              t={props.t}
              visit={visit}
            />
          </SidebarVisitCardSection>
        </div>
        {showAddVisitButton ? (
          <div className="px-4 pb-2">
            <SidebarGhostAction
              label={props.t('teethDiagram.addNewVisitGhost')}
              disabled={props.isAddVisitDisabled}
              onClick={() => {
                props.onAddVisit?.();
              }}
            />
          </div>
        ) : showAddVisitSlot ? (
          <SidebarGhostActionPlaceholder />
        ) : null}
      </div>
      {showFooter ? (
        <SidebarCardFooter
          totalPrice={visit.totalPrice}
          invoiceId={visit.invoiceId}
          invoicePaidAmount={visit.invoicePaidAmount}
          canViewInvoiceAmount={canViewInvoice}
          canPay={
            sidebarVisitCard.canPayInvoice &&
            canViewInvoice &&
            (props.hasPaymentPermission ?? true)
          }
          payLabel={props.t('teethDiagram.payInvoice')}
          onPayInvoice={sidebarVisitCard.handlePayInvoice}
        />
      ) : null}
    </div>
  );
});
