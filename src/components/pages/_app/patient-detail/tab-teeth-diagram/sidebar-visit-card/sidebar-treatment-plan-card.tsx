import type { ReactNode } from 'react';
import { CaretRightIcon, TrashIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import {
  SidebarCardFooter,
  SidebarGhostAction,
  sidebarVisitCardRootClass
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card';
import { IconButton } from '@/components/ui/icon-button';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';
import { parseNumeric } from '@/utils/common/currency';

const INSTANT_TRANSITION = { duration: 0 } as const;
const TREATMENT_PLAN_CARD_MORPH_DURATION_SECONDS = 0.38;

const CHEVRON_TRANSITION = {
  duration: 0.22,
  ease: [0.22, 1, 0.36, 1] as const
};

const CARD_LAYOUT_TRANSITION = {
  duration: TREATMENT_PLAN_CARD_MORPH_DURATION_SECONDS,
  ease: [0.16, 1, 0.3, 1] as const
};

const HEADER_ENTRANCE_TRANSITION = {
  duration: 0.38,
  ease: [0.16, 1, 0.3, 1] as const
};

const FOOTER_ENTRANCE_TRANSITION = {
  duration: 0.35,
  delay: 0.06,
  ease: [0.16, 1, 0.3, 1] as const
};

const PANEL_TRANSITION_MS = 380;
const PANEL_TRANSITION_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';

interface SidebarTreatmentPlanCardProps {
  title: string;
  children: ReactNode;
  isCollapsed: boolean;
  totalPrice: number | string;
  invoicePaidAmount?: number;
  canPayInvoice: boolean;
  treatmentPlanId: string;
  invoiceId: string | null;
  invoiceStatus: string | null;
  onToggleCollapse: () => void;
  onCreateVisit: () => void;
  onPayInvoice?: () => Promise<void>;
  onPrefetchInvoice?: () => void;
  onRequestDelete?: () => void;
  canDelete?: boolean;
  deleteTooltip?: string;
  shouldAnimateEntrance?: boolean;
  allowOverflow?: boolean;
  entranceShellMinHeightPx?: number;
  t: TFunction;
}

export function SidebarTreatmentPlanCard(props: SidebarTreatmentPlanCardProps) {
  const { i18n } = useTranslation();
  const cardDir = i18n.dir() as 'rtl' | 'ltr';
  const systemReducedMotion = useReducedMotion();
  const appReduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const shouldReduceMotion = appReduceMotion || systemReducedMotion;
  const canResolveInvoiceForPay =
    Boolean(props.invoiceId) ||
    (Boolean(props.treatmentPlanId) &&
      !props.treatmentPlanId.startsWith('temp-treatment-plan-'));
  const canPayTreatmentPlanFooter =
    props.canPayInvoice &&
    canResolveInvoiceForPay &&
    props.invoiceStatus !== 'paid' &&
    props.invoiceStatus !== 'cancelled' &&
    parseNumeric(props.totalPrice) > 0;
  const chevronRotation = props.isCollapsed
    ? cardDir === 'rtl'
      ? 180
      : 0
    : 90;
  const chevronTransition = shouldReduceMotion
    ? INSTANT_TRANSITION
    : CHEVRON_TRANSITION;
  const panelGridStyle = shouldReduceMotion
    ? undefined
    : {
        transition: `grid-template-rows ${PANEL_TRANSITION_MS}ms ${PANEL_TRANSITION_EASING}`
      };
  const shouldAnimateHeader = Boolean(
    props.shouldAnimateEntrance && !shouldReduceMotion
  );
  const shouldAllowOverflow = Boolean(
    (props.allowOverflow && !props.isCollapsed) ||
    (props.shouldAnimateEntrance && !props.isCollapsed)
  );
  const shellMinHeightStyle =
    props.entranceShellMinHeightPx != null
      ? ({ minHeight: props.entranceShellMinHeightPx } as const)
      : undefined;

  return (
    <motion.div
      initial={false}
      transition={CARD_LAYOUT_TRANSITION}
      dir={cardDir}
      onMouseEnter={props.onPrefetchInvoice}
      style={shellMinHeightStyle}
      className={cn(
        sidebarVisitCardRootClass,
        shouldAllowOverflow ? 'overflow-visible' : 'overflow-hidden',
        'rounded-2xl hover:border-border-dark/35'
      )}
    >
      <motion.div
        initial={shouldAnimateHeader ? { opacity: 0, y: -10 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={
          shouldAnimateHeader ? HEADER_ENTRANCE_TRANSITION : INSTANT_TRANSITION
        }
        className="relative flex w-full items-center gap-1 px-4 pt-4 pb-3"
      >
        <span className="pointer-events-none min-w-0 flex-1 text-start">
          <span className="block text-base font-medium leading-6 text-text-primary">
            {props.title}
          </span>
        </span>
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
          <motion.span
            initial={false}
            animate={{ rotate: chevronRotation }}
            transition={chevronTransition}
            aria-hidden="true"
          >
            <CaretRightIcon className="size-5" weight="bold" />
          </motion.span>
        </span>
        <button
          type="button"
          className="absolute inset-0 z-[1] cursor-pointer rounded-t-2xl"
          onClick={props.onToggleCollapse}
          aria-expanded={!props.isCollapsed}
          aria-label={props.t('teethDiagram.treatmentPlanCollapseToggle')}
        />
      </motion.div>
      <div
        className={cn(
          shouldAllowOverflow
            ? 'grid overflow-visible'
            : 'grid overflow-hidden',
          props.isCollapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'
        )}
        style={panelGridStyle}
      >
        <div
          className="min-h-0"
          aria-hidden={props.isCollapsed}
          {...(props.isCollapsed ? { inert: true as const } : {})}
        >
          <div className="space-y-3 px-4 pt-1 pb-4">
            {props.children}
            <SidebarGhostAction
              label={props.t('teethDiagram.addNewVisitGhost')}
              onClick={() => {
                props.onCreateVisit();
              }}
            />
          </div>
        </div>
      </div>
      <motion.div
        initial={shouldAnimateHeader ? { opacity: 0, y: 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={
          shouldAnimateHeader ? FOOTER_ENTRANCE_TRANSITION : INSTANT_TRANSITION
        }
      >
        <SidebarCardFooter
          totalPrice={props.totalPrice}
          invoiceId={props.invoiceId}
          invoicePaidAmount={props.invoicePaidAmount}
          canPay={canPayTreatmentPlanFooter}
          payLabel={props.t('teethDiagram.payInvoice')}
          onPayInvoice={(event) => {
            event.stopPropagation();
            void props.onPayInvoice?.();
          }}
        />
      </motion.div>
    </motion.div>
  );
}
