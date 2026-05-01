import { type MouseEvent, memo, useCallback, useMemo } from 'react';
import type { VisitResponse } from '@/lib/convex/data/visits';
import {
  FirstAidKitIcon,
  PlusCircleIcon,
  ReceiptIcon,
  ToothIcon,
  TrashIcon
} from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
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

const visitCardChipStaticClass = cn(
  visitCardChipClass,
  'pointer-events-none min-w-0 w-full gap-1 text-start text-sm leading-4 text-text-primary'
);

const visitCardDateTextClass =
  "min-w-0 flex-1 whitespace-normal text-start font-['Tajawal',sans-serif] text-base font-normal leading-6 text-[#0A0A0A] [leading-trim:both] [text-edge:cap]";

const VISIT_CARD_MORPH_DURATION_SECONDS = 0.38;

export const sidebarVisitCardRootClass =
  'group relative w-full rounded-2xl border-solid bg-background-base text-start shadow-none';

const VISIT_BODY_LAYOUT_TRANSITION = {
  duration: VISIT_CARD_MORPH_DURATION_SECONDS,
  ease: [0.16, 1, 0.3, 1] as const
};

const NO_MOTION_TRANSITION = { duration: 0 } as const;

const VISIT_BODY_STYLE_TRANSITION = {
  duration: VISIT_CARD_MORPH_DURATION_SECONDS,
  ease: [0.16, 1, 0.3, 1] as const
};

const VISIT_BODY_STATIC_STYLE = {
  borderStyle: 'solid',
  borderColor: 'var(--border-default)'
} as const;

const STANDALONE_VISIT_BODY_ANIMATE = {
  borderWidth: 0,
  paddingInline: 16,
  paddingTop: 16,
  paddingBottom: 0
} as const;

const NESTED_VISIT_BODY_ANIMATE = {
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
  const label = formatVisitScheduleLabel({
    visit: props.visit,
    locale: props.locale,
    notScheduledLabel: props.notScheduledLabel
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
  canPay: boolean;
  payLabel: string;
  onPayInvoice?: (event: MouseEvent<HTMLButtonElement>) => void;
}

export function SidebarCardFooter(props: SidebarCardFooterProps) {
  const total = parseNumeric(props.totalPrice);
  const paid = parseNumeric(props.invoicePaidAmount);

  return (
    <div className="flex items-center justify-between gap-3 border-t border-border-default px-4 pt-2.5 pb-3">
      <div
        className="flex min-w-0 flex-wrap items-baseline gap-x-0.5 gap-y-0.5 text-base font-medium leading-6 tabular-nums"
        dir="ltr"
      >
        <span translate="no" className="text-text-primary">
          {formatCurrency(total)}
        </span>
        <span className="font-normal text-text-secondary">/</span>
        <span translate="no" className="text-success">
          {formatCurrencyAmountOnly(paid)}
        </span>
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
      <span className="min-w-0" dir="auto">
        {props.label}
      </span>
    </Button>
  );
}

interface SidebarVisitCardHeaderProps {
  deleteTooltip: string;
  locale: string;
  notScheduledLabel: string;
  onDelete: () => void;
  showSchedule: boolean;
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

  if (!props.showSchedule) {
    return <div className="flex justify-end">{deleteButton}</div>;
  }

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
  showVisitSummary: boolean;
  sidebarVisitCard: ReturnType<typeof useSidebarVisitCard>;
  t: TFunction;
  visit: VisitResponse;
}

interface SidebarSummaryChipProps {
  icon: typeof ToothIcon | typeof FirstAidKitIcon;
  count: number;
  label: string;
}

function SidebarSummaryChip(props: SidebarSummaryChipProps) {
  const Icon = props.icon;

  return (
    <div className={visitCardChipStaticClass}>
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

function SidebarVisitCardSection(props: {
  disabled: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      layout={!props.disabled}
      transition={
        props.disabled ? NO_MOTION_TRANSITION : VISIT_BODY_LAYOUT_TRANSITION
      }
    >
      {props.children}
    </motion.div>
  );
}

function SidebarVisitCardSummary(props: SidebarVisitCardSummaryProps) {
  return (
    <div className="grid grid-cols-2 gap-1">
      <BranchPickerPopover
        visit={props.visit}
        branches={props.branches}
        currentBranch={props.sidebarVisitCard.currentBranch}
        isOpen={props.sidebarVisitCard.isBranchPopoverOpen}
        onOpenChange={props.sidebarVisitCard.setIsBranchPopoverOpen}
        onSelect={props.sidebarVisitCard.handleBranchSelect}
        t={props.t}
        triggerClassName={visitCardChipClass}
      />
      <DentistPickerPopover
        visit={props.visit}
        dentists={props.dentists}
        currentDentist={props.sidebarVisitCard.currentDentist}
        isOpen={props.sidebarVisitCard.isDentistPopoverOpen}
        onOpenChange={props.sidebarVisitCard.setIsDentistPopoverOpen}
        onSelect={props.sidebarVisitCard.handleDentistSelect}
        t={props.t}
        triggerClassName={visitCardChipClass}
      />
      {props.showVisitSummary ? (
        <div className="contents">
          <SidebarSummaryChip
            icon={ToothIcon}
            count={props.sidebarVisitCard.treatmentCount}
            label={props.t('teethDiagram.treatmentsChipLabel')}
          />
          <SidebarSummaryChip
            icon={FirstAidKitIcon}
            count={props.sidebarVisitCard.stockItemCount}
            label={props.t('teethDiagram.equipmentChipLabel')}
          />
        </div>
      ) : null}
    </div>
  );
}

interface SidebarVisitCardProps {
  visit: VisitResponse;
  isSelected: boolean;
  isLocked: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onPayInvoice?: () => Promise<void>;
  hasPaymentPermission?: boolean;
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  stockItems: VisitStockItem[];
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  t: TFunction;
  locale: string;
  useVisits?: boolean;
  variant?: 'standalone' | 'nested';
  onAddVisit?: () => void;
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
    useVisits: props.useVisits
  });
  const variant = props.variant ?? 'standalone';
  const showVisits = props.useVisits ?? true;
  const isNested = variant === 'nested';
  const layoutEnabled = !isNested;
  const showSchedule = isNested || showVisits;
  const showVisitSummary = isNested || showVisits;
  const showAddVisitButton = layoutEnabled && showVisits && !!props.onAddVisit;
  const showFooter = layoutEnabled;
  const cardDir = i18n.dir() as 'rtl' | 'ltr';
  const visitBodyLayoutId = `visit-card-body-${visit.id}`;
  const visitBodyAnimate = isNested
    ? NESTED_VISIT_BODY_ANIMATE
    : STANDALONE_VISIT_BODY_ANIMATE;
  const systemReducedMotion = useReducedMotion();
  const visitMorphTransition =
    systemReducedMotion || isNested
      ? NO_MOTION_TRANSITION
      : {
          ...VISIT_BODY_STYLE_TRANSITION,
          layout: {
            duration: VISIT_CARD_MORPH_DURATION_SECONDS,
            ease: [0.16, 1, 0.3, 1] as const
          }
        };
  const outerShellTransition = visitMorphTransition;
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
  const outerShellAnimate =
    variant === 'standalone'
      ? {
          borderWidth: 1,
          borderColor: isSelected
            ? SELECTED_STANDALONE_BORDER_COLOR
            : 'var(--border-default)'
        }
      : undefined;

  return (
    <motion.div
      layout={layoutEnabled}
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
      initial={false}
      animate={outerShellAnimate}
      transition={outerShellTransition}
      className={cn(
        sidebarVisitCardRootClass,
        'cursor-pointer overflow-hidden',
        layoutEnabled && isSelected && 'ring-1 ring-primary/10',
        props.isNotificationHighlighted &&
          'bg-primary/10 transition-colors duration-300',
        isNested && 'border border-border-default text-start',
        isNested &&
          isSelected &&
          'border-[color:color-mix(in_srgb,var(--primary)_75%,var(--border-default))]'
      )}
    >
      <div className={cn('flex flex-col', layoutEnabled && 'gap-2')}>
        <motion.div
          layout={layoutEnabled}
          layoutId={isNested ? undefined : visitBodyLayoutId}
          initial={false}
          animate={visitBodyAnimate}
          transition={visitMorphTransition}
          className={cn(
            'flex flex-col gap-2 bg-background-base shadow-none transition-colors duration-300',
            props.isNotificationHighlighted && 'bg-primary/10'
          )}
          style={isNested ? undefined : VISIT_BODY_STATIC_STYLE}
        >
          <SidebarVisitCardSection disabled={!layoutEnabled}>
            <SidebarVisitCardHeader
              deleteTooltip={props.t('common.delete')}
              locale={props.locale}
              notScheduledLabel={props.t('teethDiagram.notScheduled')}
              onDelete={props.onDelete}
              showSchedule={showSchedule}
              visit={visit}
            />
          </SidebarVisitCardSection>
          <SidebarVisitCardSection disabled={!layoutEnabled}>
            <SidebarVisitCardSummary
              dentists={props.dentists}
              branches={props.branches}
              showVisitSummary={showVisitSummary}
              sidebarVisitCard={sidebarVisitCard}
              t={props.t}
              visit={visit}
            />
          </SidebarVisitCardSection>
        </motion.div>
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
        ) : null}
      </div>
      {showFooter ? (
        <SidebarCardFooter
          totalPrice={visit.totalPrice}
          invoiceId={visit.invoiceId}
          invoicePaidAmount={visit.invoicePaidAmount}
          canPay={
            sidebarVisitCard.canPayInvoice &&
            (props.hasPaymentPermission ?? true)
          }
          payLabel={props.t('teethDiagram.payInvoice')}
          onPayInvoice={sidebarVisitCard.handlePayInvoice}
        />
      ) : null}
    </motion.div>
  );
});
