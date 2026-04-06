import { type MouseEvent, memo, useCallback, useMemo } from 'react';
import type { VisitResponse } from '@/api/visits/types';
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
import { useMouseImmediatePress } from '@/hooks/common/use-mouse-immediate-press';
import {
  resolveDurationMinutes,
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
import {
  formatDayMonth,
  formatDurationHumanReadable,
  formatTime
} from '@/utils/common/date-format';

export const sidebarVisitCardRootClass =
  'group relative w-full border border-solid border-border-default bg-background-base text-start shadow-none transition-[border-color,box-shadow,background-color] duration-200';

const visitCardChipClass =
  'flex min-h-0 items-center border-0 bg-visit-card-chip-fill px-2 py-2.5 shadow-none rounded-xl';

const visitCardChipStaticClass = cn(
  visitCardChipClass,
  'pointer-events-none min-w-0 w-full gap-1 text-start text-sm leading-4 text-text-primary'
);

const visitCardDateTextClass =
  "min-w-0 flex-1 whitespace-normal text-start font-['Tajawal',sans-serif] text-base font-normal leading-6 text-[#0A0A0A] [leading-trim:both] [text-edge:cap]";

const VISIT_CARD_MORPH_DURATION_SECONDS = 0.38;

const VISIT_BODY_LAYOUT_TRANSITION = {
  duration: VISIT_CARD_MORPH_DURATION_SECONDS,
  ease: [0.16, 1, 0.3, 1] as const
};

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
  const label =
    props.visit.scheduledAt != null
      ? (() => {
          const datePart = `${formatDayMonth(props.locale, props.visit.scheduledAt)}, ${formatTime(props.locale, props.visit.scheduledAt)}`;
          if (!props.visit.endTime) return datePart;
          const durationText = formatDurationHumanReadable(
            resolveDurationMinutes(
              props.visit.scheduledAt,
              props.visit.endTime
            ),
            props.locale as 'ar' | 'en'
          );
          if (!durationText) return datePart;

          return `${datePart} (${durationText})`;
        })()
      : props.notScheduledLabel;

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
  const paid =
    props.invoiceId != null ? parseNumeric(props.invoicePaidAmount) : 0;

  return (
    <div className="flex items-center justify-between gap-3 border-t border-border-default px-4 pt-2.5 pb-3">
      <div
        className="flex min-w-0 flex-wrap items-baseline gap-x-0.5 gap-y-0.5 text-base font-medium leading-6 tabular-nums"
        dir="ltr"
      >
        <span translate="no" className="text-text-primary">
          {formatCurrency(total)}
        </span>
        <span className="font-normal text-text-secondary" aria-hidden="true">
          /
        </span>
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
        <ReceiptIcon
          className="size-3.5 shrink-0"
          weight="duotone"
          aria-hidden="true"
        />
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
          <div className={visitCardChipStaticClass}>
            <ToothIcon
              size={16}
              weight="duotone"
              aria-hidden="true"
              className="size-4 shrink-0 text-text-primary"
            />
            <span className="min-w-0 flex-1 text-start">
              <span className="text-text-primary">
                {props.t('teethDiagram.treatmentsChipLabel')}
              </span>{' '}
              <span
                className="font-medium text-text-primary tabular-nums"
                dir="ltr"
                translate="no"
              >
                ({props.sidebarVisitCard.treatmentCount})
              </span>
            </span>
          </div>
          <div className={visitCardChipStaticClass}>
            <FirstAidKitIcon
              size={16}
              weight="duotone"
              aria-hidden="true"
              className="size-4 shrink-0 text-text-primary"
            />
            <span className="min-w-0 flex-1 text-start">
              <span className="text-text-primary">
                {props.t('teethDiagram.equipmentChipLabel')}
              </span>{' '}
              <span
                className="font-medium text-text-primary tabular-nums"
                dir="ltr"
                translate="no"
              >
                ({props.sidebarVisitCard.stockItemCount})
              </span>
            </span>
          </div>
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
  onPrefetchInvoice?: () => void;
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
  const showSchedule = variant === 'nested' ? true : showVisits;
  const showVisitSummary = variant === 'nested' ? true : showVisits;
  const showAddVisitButton =
    variant === 'standalone' && showVisits && Boolean(props.onAddVisit);
  const showFooter = variant === 'standalone';
  const cardDir = i18n.dir() as 'rtl' | 'ltr';
  const visitBodyLayoutId = `visit-card-body-${visit.id}`;
  const standaloneCardStateClass = isSelected ? 'ring-1 ring-primary/10' : '';
  const nestedCardStateClass = isSelected
    ? 'border-[color:color-mix(in_srgb,var(--primary)_75%,var(--border-default))]'
    : '';
  const visitBodyAnimate =
    variant === 'nested'
      ? NESTED_VISIT_BODY_ANIMATE
      : STANDALONE_VISIT_BODY_ANIMATE;
  const isNested = variant === 'nested';
  const systemReducedMotion = useReducedMotion();
  const visitMorphTransition =
    systemReducedMotion || isNested
      ? { duration: 0 }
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
      const t = event.target;
      if (!(t instanceof Element)) return true;
      const interactive = t.closest(
        'button, a[href], input, select, textarea'
      );
      if (!interactive) return true;
      return !event.currentTarget.contains(interactive);
    },
    []
  );
  const selectPress = useMemo(
    () =>
      bindPress(
        () => props.onSelect(),
        canHandleVisitCardImmediatePress
      ),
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
      layout={!isNested}
      dir={cardDir}
      role="button"
      tabIndex={0}
      onPointerDown={selectPress.onPointerDown}
      onPointerUp={selectPress.onPointerUp}
      onPointerCancel={selectPress.onPointerCancel}
      onClick={selectPress.onClick}
      onMouseEnter={props.onPrefetchInvoice}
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
        'group relative w-full rounded-2xl border-solid bg-background-base text-start shadow-none',
        variant === 'standalone' && 'cursor-pointer overflow-hidden',
        variant === 'standalone' && standaloneCardStateClass,
        variant === 'nested' &&
          'cursor-pointer overflow-hidden border border-border-default text-start',
        variant === 'nested' && nestedCardStateClass
      )}
    >
      <div className={cn('flex flex-col', variant === 'standalone' && 'gap-2')}>
        <motion.div
          layout={!isNested}
          layoutId={isNested ? undefined : visitBodyLayoutId}
          initial={false}
          animate={visitBodyAnimate}
          transition={visitMorphTransition}
          className="flex flex-col gap-2 bg-background-base shadow-none"
          style={isNested ? undefined : VISIT_BODY_STATIC_STYLE}
        >
          <motion.div
            layout={!isNested}
            transition={
              isNested ? { duration: 0 } : VISIT_BODY_LAYOUT_TRANSITION
            }
          >
            <SidebarVisitCardHeader
              deleteTooltip={props.t('common.delete')}
              locale={props.locale}
              notScheduledLabel={props.t('teethDiagram.notScheduled')}
              onDelete={props.onDelete}
              showSchedule={showSchedule}
              visit={visit}
            />
          </motion.div>
          <motion.div
            layout={!isNested}
            transition={
              isNested ? { duration: 0 } : VISIT_BODY_LAYOUT_TRANSITION
            }
          >
            <SidebarVisitCardSummary
              dentists={props.dentists}
              branches={props.branches}
              showVisitSummary={showVisitSummary}
              sidebarVisitCard={sidebarVisitCard}
              t={props.t}
              visit={visit}
            />
          </motion.div>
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
