import {
  type ReactNode,
  forwardRef,
  memo,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type { StockItemListItem } from '@/api/stock/types';
import type { VisitResponse } from '@/api/visits/types';
import {
  CalendarBlankIcon,
  CalendarIcon,
  ReceiptIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import {
  type HTMLMotionProps,
  LayoutGroup,
  motion,
  useReducedMotion
} from 'motion/react';
import { SidebarVisitCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card';
import { SidebarTreatmentPlanCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/sidebar-treatment-plan-card';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import { VisitCardPickersCoordinatorProvider } from '@/hooks/pages/_app/patient-detail/visit-card-pickers-coordinator';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

const VISIT_ENTRANCE_EASE = [0.2, 0.85, 0.35, 1] as const;
const VISIT_LAYOUT_TRANSITION = {
  duration: 0.38,
  ease: [0.16, 1, 0.3, 1] as const
};
const VISIT_HEIGHT_TRANSITION =
  'grid-template-rows 380ms cubic-bezier(0.16, 1, 0.3, 1)';
const VISIT_SCROLL_OFFSET_CLASS = 'scroll-mb-24';
const VISIT_SCROLL_TOP_OFFSET_PX = 12;
const VISIT_SCROLL_BOTTOM_OFFSET_PX = 112;
const VISIT_SCROLL_EPSILON_PX = 2;
const EMPTY_VISIT_STOCK_ITEMS: VisitStockItem[] = [];

interface VisitsListContentProps {
  sidebarVisits: SidebarVisitsHook;
  stockItemsMap?: Record<string, VisitStockItem[]>;
  onSelectStockItem?: (
    visitId: string,
    item: StockItemListItem,
    quantity: number
  ) => void;
  onRemoveStockItem?: (visitId: string, itemId: string) => void;
  onUpdateStockItemQuantity?: (
    visitId: string,
    stockItemId: string,
    quantity: number
  ) => void;
}

interface StableVisitCardActions {
  onSelect: () => void;
  onDelete: () => void;
  onPayInvoice: () => Promise<void>;
  onPrefetchInvoice: () => void;
  onSelectStockItem: (item: StockItemListItem, quantity: number) => void;
  onRemoveStockItem: (itemId: string) => void;
  onUpdateStockItemQuantity: (stockItemId: string, quantity: number) => void;
  onAddVisit: () => void;
}

function areVisitStockItemsEqual(
  left: VisitStockItem[],
  right: VisitStockItem[]
): boolean {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  return left.every((leftItem, index) => {
    const rightItem = right[index];

    if (!rightItem) {
      return false;
    }

    return (
      leftItem.id === rightItem.id &&
      leftItem.stockItemId === rightItem.stockItemId &&
      leftItem.name === rightItem.name &&
      (leftItem.imageUrl ?? null) === (rightItem.imageUrl ?? null) &&
      leftItem.quantity === rightItem.quantity &&
      (leftItem.maxQuantity ?? null) === (rightItem.maxQuantity ?? null)
    );
  });
}

function canPayVisitInvoice(visit: {
  invoiceId?: string | null;
  invoiceStatus?: string | null;
  id: string;
}): boolean {
  return (
    Boolean(visit.invoiceId) &&
    visit.invoiceStatus !== 'paid' &&
    visit.invoiceStatus !== 'cancelled' &&
    !visit.id.startsWith('temp-')
  );
}

interface VisitCardShellProps {
  visitId: string;
  visitRenderId: string;
  variant: 'standalone' | 'nested';
  shouldAnimate: boolean;
  shouldReduceMotion: boolean;
  allowOverflow?: boolean;
  visitRefs: SidebarVisitsHook['visitRefs'];
  children: ReactNode;
}

const VisitCardShell = forwardRef<
  HTMLDivElement,
  VisitCardShellProps & Omit<HTMLMotionProps<'div'>, 'ref'>
>(function VisitCardShell(props, forwardedRef) {
  const {
    children,
    visitId,
    visitRenderId,
    variant,
    shouldAnimate,
    shouldReduceMotion,
    allowOverflow = false,
    visitRefs,
    className,
    style,
    ...restProps
  } = props;
  const [isEntered, setIsEntered] = useState(
    shouldReduceMotion || !shouldAnimate || variant === 'standalone'
  );

  useLayoutEffect(() => {
    if (variant !== 'nested') {
      setIsEntered(true);

      return;
    }

    if (shouldReduceMotion || !shouldAnimate) {
      setIsEntered(true);

      return;
    }

    setIsEntered(false);

    const rafId = window.requestAnimationFrame(() => {
      setIsEntered(true);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [variant, shouldAnimate, shouldReduceMotion, visitRenderId]);

  const setVisitRef = (el: HTMLDivElement | null) => {
    if (typeof forwardedRef === 'function') {
      forwardedRef(el);
    } else if (forwardedRef) {
      forwardedRef.current = el;
    }

    if (el) {
      visitRefs.current.set(visitId, el);
    } else {
      visitRefs.current.delete(visitId);
    }
  };

  const isNested = variant === 'nested';
  const nestedEntranceMotion = isNested && shouldAnimate && !shouldReduceMotion;

  return (
    <motion.div
      layout={variant === 'standalone'}
      initial={false}
      transition={VISIT_LAYOUT_TRANSITION}
      ref={setVisitRef}
      {...restProps}
      className={cn(
        className,
        VISIT_SCROLL_OFFSET_CLASS,
        isNested &&
          cn(
            allowOverflow
              ? 'relative z-10 grid overflow-visible'
              : 'grid overflow-hidden',
            isEntered ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
          )
      )}
      style={
        nestedEntranceMotion
          ? { ...style, transition: VISIT_HEIGHT_TRANSITION }
          : style
      }
    >
      {isNested ? (
        <div className="min-h-0">
          <motion.div
            initial={false}
            animate={
              nestedEntranceMotion
                ? isEntered
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 18 }
                : { opacity: 1, y: 0 }
            }
            transition={
              shouldReduceMotion || !nestedEntranceMotion
                ? { duration: 0 }
                : {
                    duration: 0.38,
                    delay: isEntered ? 0.08 : 0,
                    ease: VISIT_ENTRANCE_EASE
                  }
            }
            className="flex min-h-full flex-col justify-end"
            style={
              nestedEntranceMotion
                ? { willChange: 'transform, opacity' }
                : undefined
            }
          >
            {children}
          </motion.div>
        </div>
      ) : (
        <motion.div
          initial={
            shouldReduceMotion
              ? false
              : shouldAnimate
                ? { opacity: 0, y: 14 }
                : false
          }
          animate={{ opacity: 1, y: 0 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : shouldAnimate
                ? {
                    duration: 0.42,
                    ease: VISIT_ENTRANCE_EASE
                  }
                : {
                    duration: 0.32,
                    ease: VISIT_ENTRANCE_EASE
                  }
          }
          style={
            shouldAnimate ? { willChange: 'transform, opacity' } : undefined
          }
        >
          {children}
        </motion.div>
      )}
    </motion.div>
  );
});

function VisitsListContentComponent(props: VisitsListContentProps) {
  const {
    t,
    locale,
    diagram,
    sidebarListItems,
    handlePayInvoice,
    handlePayTreatmentPlanInvoice,
    prefetchInvoice,
    prefetchTreatmentPlanInvoice,
    handleGoToCalendar,
    handleGoToPatientInformation,
    useVisits,
    visitRefs,
    handleRequestDelete,
    handleRequestDeleteTreatmentPlan,
    canDeleteVisit,
    canDeleteTreatmentPlan,
    canPayInvoice,
    collapsedTreatmentPlanIds,
    toggleTreatmentPlanCollapsed,
    createVisitInTreatmentPlan,
    createTreatmentPlanFromVisit,
    canCreateTreatmentPlanFromVisit,
    isCreatingTreatmentPlanFromVisit,
    isTreatmentPlansLoading,
    visitEntranceIds
  } = props.sidebarVisits;

  const systemReduceMotion = useReducedMotion();
  const appReduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const shouldReduceMotion = Boolean(appReduceMotion || systemReduceMotion);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const visitById = useMemo(() => {
    const nextVisitById = new Map<string, VisitResponse>();

    for (const item of sidebarListItems) {
      if (item.type === 'visit') {
        nextVisitById.set(item.visit.id, item.visit);

        continue;
      }

      for (const visit of item.visits) {
        nextVisitById.set(visit.id, visit);
      }
    }

    return nextVisitById;
  }, [sidebarListItems]);
  const visitByIdRef = useRef(visitById);
  const stockItemsMapRef = useRef(props.stockItemsMap);
  const selectVisitRef = useRef(diagram.selectVisit);
  const handleRequestDeleteRef = useRef(handleRequestDelete);
  const handlePayInvoiceRef = useRef(handlePayInvoice);
  const prefetchInvoiceRef = useRef(prefetchInvoice);
  const onSelectStockItemRef = useRef(props.onSelectStockItem);
  const onRemoveStockItemRef = useRef(props.onRemoveStockItem);
  const onUpdateStockItemQuantityRef = useRef(props.onUpdateStockItemQuantity);
  const createTreatmentPlanFromVisitRef = useRef(createTreatmentPlanFromVisit);
  const stableVisitStockItemsRef = useRef<Map<string, VisitStockItem[]>>(
    new Map()
  );
  const stableVisitCardActionsRef = useRef<Map<string, StableVisitCardActions>>(
    new Map()
  );

  visitByIdRef.current = visitById;
  stockItemsMapRef.current = props.stockItemsMap;
  selectVisitRef.current = diagram.selectVisit;
  handleRequestDeleteRef.current = handleRequestDelete;
  handlePayInvoiceRef.current = handlePayInvoice;
  prefetchInvoiceRef.current = prefetchInvoice;
  onSelectStockItemRef.current = props.onSelectStockItem;
  onRemoveStockItemRef.current = props.onRemoveStockItem;
  onUpdateStockItemQuantityRef.current = props.onUpdateStockItemQuantity;
  createTreatmentPlanFromVisitRef.current = createTreatmentPlanFromVisit;

  const getStableStockItems = useCallback((visitId: string) => {
    const nextStockItems =
      stockItemsMapRef.current?.[visitId] ?? EMPTY_VISIT_STOCK_ITEMS;
    const previousStockItems = stableVisitStockItemsRef.current.get(visitId);

    if (
      previousStockItems &&
      areVisitStockItemsEqual(previousStockItems, nextStockItems)
    ) {
      return previousStockItems;
    }

    stableVisitStockItemsRef.current.set(visitId, nextStockItems);

    return nextStockItems;
  }, []);

  const getVisitCardActions = useCallback(
    (visitId: string): StableVisitCardActions => {
      const existingActions = stableVisitCardActionsRef.current.get(visitId);

      if (existingActions) {
        return existingActions;
      }

      const nextActions: StableVisitCardActions = {
        onSelect: () => {
          selectVisitRef.current(visitId);
        },
        onDelete: () => {
          const visit = visitByIdRef.current.get(visitId);

          if (!visit) {
            return;
          }

          handleRequestDeleteRef.current(visit);
        },
        onPayInvoice: async () => {
          const visit = visitByIdRef.current.get(visitId);

          if (!visit) {
            return;
          }

          await handlePayInvoiceRef.current(visit);
        },
        onPrefetchInvoice: () => {
          const visit = visitByIdRef.current.get(visitId);

          if (!visit) {
            return;
          }

          prefetchInvoiceRef.current(visit);
        },
        onSelectStockItem: (item, quantity) => {
          onSelectStockItemRef.current?.(visitId, item, quantity);
        },
        onRemoveStockItem: (itemId) => {
          onRemoveStockItemRef.current?.(visitId, itemId);
        },
        onUpdateStockItemQuantity: (stockItemId, quantity) => {
          onUpdateStockItemQuantityRef.current?.(
            visitId,
            stockItemId,
            quantity
          );
        },
        onAddVisit: () => {
          void createTreatmentPlanFromVisitRef.current(visitId);
        }
      };

      stableVisitCardActionsRef.current.set(visitId, nextActions);

      return nextActions;
    },
    []
  );

  const alignVisitInScrollContainer = useCallback(
    (visitId: string) => {
      const container = listContainerRef.current;
      const element = visitRefs.current.get(visitId);
      if (!container || !element || !element.isConnected) {
        return false;
      }

      const containerRect = container.getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();
      const currentScrollTop = container.scrollTop;
      const visitTop = elementRect.top - containerRect.top + currentScrollTop;
      const visitBottom =
        elementRect.bottom - containerRect.top + currentScrollTop;
      const minVisibleTop = currentScrollTop + VISIT_SCROLL_TOP_OFFSET_PX;
      const maxVisibleBottom =
        currentScrollTop +
        container.clientHeight -
        VISIT_SCROLL_BOTTOM_OFFSET_PX;
      let nextScrollTop = currentScrollTop;

      if (visitTop < minVisibleTop) {
        nextScrollTop = visitTop - VISIT_SCROLL_TOP_OFFSET_PX;
      } else if (visitBottom > maxVisibleBottom) {
        nextScrollTop =
          visitBottom - container.clientHeight + VISIT_SCROLL_BOTTOM_OFFSET_PX;
      }

      const maxScrollTop = Math.max(
        0,
        container.scrollHeight - container.clientHeight
      );
      const clampedScrollTop = Math.max(
        0,
        Math.min(maxScrollTop, nextScrollTop)
      );

      if (
        Math.abs(clampedScrollTop - currentScrollTop) <= VISIT_SCROLL_EPSILON_PX
      ) {
        return true;
      }

      container.scrollTop = clampedScrollTop;

      return true;
    },
    [visitRefs]
  );

  useLayoutEffect(() => {
    const selectedVisitId = diagram.selectedVisitId;
    if (!selectedVisitId) {
      return;
    }
    const activeSelectedVisitId = selectedVisitId;

    let frameId: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      scheduleAlign();
    });

    function runAlign() {
      frameId = null;
      alignVisitInScrollContainer(activeSelectedVisitId);
    }

    function scheduleAlign() {
      if (frameId !== null) {
        return;
      }

      frameId = window.requestAnimationFrame(runAlign);
    }

    scheduleAlign();

    const container = listContainerRef.current;
    if (container) {
      resizeObserver.observe(container);
    }

    const element = visitRefs.current.get(activeSelectedVisitId);
    if (element) {
      resizeObserver.observe(element);
    }

    return () => {
      resizeObserver.disconnect();
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [
    alignVisitInScrollContainer,
    collapsedTreatmentPlanIds,
    diagram.selectedVisitId,
    visitRefs
  ]);

  const renderVisitCard = (
    visit: VisitResponse,
    variant: 'standalone' | 'nested'
  ) => {
    const visitRenderId = diagram.getVisitRenderId(visit.id);
    const shouldEntranceAnimate = visitEntranceIds.has(visit.id);
    const stableVisitCardActions = getVisitCardActions(visit.id);
    const stableStockItems = getStableStockItems(visit.id);

    return (
      <div key={visitRenderId} className="w-full">
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <VisitCardShell
              visitId={visit.id}
              visitRenderId={visitRenderId}
              variant={variant}
              shouldAnimate={shouldEntranceAnimate}
              shouldReduceMotion={shouldReduceMotion}
              visitRefs={visitRefs}
            >
              <SidebarVisitCard
                visit={visit}
                isSelected={diagram.selectedVisitId === visit.id}
                isLocked={diagram.isVisitLocked(visit)}
                onSelect={stableVisitCardActions.onSelect}
                onDelete={stableVisitCardActions.onDelete}
                onPayInvoice={stableVisitCardActions.onPayInvoice}
                onPrefetchInvoice={stableVisitCardActions.onPrefetchInvoice}
                onUpdateVisit={diagram.updateVisit}
                stockItems={stableStockItems}
                dentists={diagram.dentistOptions}
                branches={diagram.branchOptions}
                t={t}
                locale={locale}
                useVisits={variant === 'nested' ? true : useVisits}
                variant={variant}
                onAddVisit={
                  variant === 'standalone' && canCreateTreatmentPlanFromVisit
                    ? stableVisitCardActions.onAddVisit
                    : undefined
                }
                isAddVisitDisabled={isCreatingTreatmentPlanFromVisit(visit.id)}
              />
            </VisitCardShell>
          </ContextMenuTrigger>
          <ContextMenuContent>
            {useVisits && (
              <ContextMenuItem
                icon={<CalendarIcon weight="duotone" />}
                onSelect={handleGoToCalendar}
              >
                {t('teethDiagram.contextMenu.goToCalendar')}
              </ContextMenuItem>
            )}
            <ContextMenuItem
              icon={<UserIcon weight="duotone" />}
              onSelect={handleGoToPatientInformation}
            >
              {t('teethDiagram.contextMenu.goToPatientInformation')}
            </ContextMenuItem>
            {canPayInvoice && canPayVisitInvoice(visit) && (
              <ContextMenuItem
                icon={<ReceiptIcon weight="duotone" />}
                onSelect={() => handlePayInvoice(visit)}
              >
                {t('teethDiagram.payInvoice')}
              </ContextMenuItem>
            )}
            {canDeleteVisit ? (
              <>
                <ContextMenuSeparator />
                <ContextMenuItem
                  destructive
                  icon={<TrashIcon weight="duotone" />}
                  onSelect={() => handleRequestDelete(visit)}
                >
                  {t('common.delete')}
                </ContextMenuItem>
              </>
            ) : null}
          </ContextMenuContent>
        </ContextMenu>
      </div>
    );
  };

  const isEmpty =
    sidebarListItems.length === 0 &&
    !diagram.isLoading &&
    !isTreatmentPlansLoading;

  return (
    <VisitCardPickersCoordinatorProvider>
      <div className="h-full space-y-1.5">
        <LayoutGroup id="patient-detail-sidebar-visits">
        <div
          ref={listContainerRef}
          className="h-full space-y-1.5 overflow-y-auto px-2 pt-2 pb-2 hide-scrollbar"
        >
          {isEmpty ? (
            <div className="flex h-full items-center justify-center py-8">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    {useVisits ? (
                      <CalendarBlankIcon className="size-5" weight="duotone" />
                    ) : (
                      <ReceiptIcon className="size-5" weight="duotone" />
                    )}
                  </EmptyMedia>
                  <EmptyTitle>
                    {useVisits
                      ? t('teethDiagram.noVisits')
                      : t('teethDiagram.noInvoices')}
                  </EmptyTitle>
                  <EmptyDescription>
                    {t(
                      'teethDiagram.dropToCreate',
                      'Drop a treatment on a tooth to start'
                    )}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          ) : null}
          {sidebarListItems.map((item) => {
            if (item.type === 'visit') {
              return renderVisitCard(item.visit, 'standalone');
            }

            return (
              <motion.div
                key={item.renderId}
                initial={false}
                transition={{ duration: 0 }}
                className="w-full"
              >
                <SidebarTreatmentPlanCard
                  title={item.plan.title}
                  isCollapsed={collapsedTreatmentPlanIds.has(item.plan.id)}
                  totalPrice={item.totalPrice}
                  invoicePaidAmount={item.invoicePaidAmount}
                  canPayInvoice={canPayInvoice}
                  treatmentPlanId={item.plan.id}
                  invoiceId={item.invoiceId}
                  invoiceStatus={item.invoiceStatus}
                  canDelete={
                    canDeleteTreatmentPlan &&
                    !item.plan.id.startsWith('temp-treatment-plan-')
                  }
                  onRequestDelete={() => {
                    handleRequestDeleteTreatmentPlan({
                      planId: item.plan.id,
                      title: item.plan.title,
                      invoicePaidAmount: item.invoicePaidAmount,
                      visitIds: item.visits.map((visit) => visit.id)
                    });
                  }}
                  onToggleCollapse={() => {
                    toggleTreatmentPlanCollapsed(item.plan.id);
                  }}
                  onCreateVisit={() => {
                    createVisitInTreatmentPlan(item.plan.id);
                  }}
                  onPayInvoice={async () => {
                    await handlePayTreatmentPlanInvoice(
                      item.invoiceId,
                      item.invoiceStatus,
                      item.plan.id,
                      item.visits
                    );
                  }}
                  onPrefetchInvoice={() => {
                    prefetchTreatmentPlanInvoice(
                      item.invoiceId,
                      item.invoiceStatus,
                      item.plan.id,
                      item.visits
                    );
                  }}
                  shouldAnimateEntrance={item.shouldAnimateEntrance}
                  allowOverflow={item.shouldAnimateEntrance}
                  entranceShellMinHeightPx={item.entranceShellMinHeightPx}
                  t={t}
                >
                  {item.visits.map((visit) => renderVisitCard(visit, 'nested'))}
                </SidebarTreatmentPlanCard>
              </motion.div>
            );
          })}
        </div>
      </LayoutGroup>
      </div>
    </VisitCardPickersCoordinatorProvider>
  );
}

function areVisitsListContentPropsEqual(
  previousProps: VisitsListContentProps,
  nextProps: VisitsListContentProps
): boolean {
  return (
    previousProps.sidebarVisits.t === nextProps.sidebarVisits.t &&
    previousProps.sidebarVisits.locale === nextProps.sidebarVisits.locale &&
    previousProps.sidebarVisits.diagram.selectedVisitId ===
      nextProps.sidebarVisits.diagram.selectedVisitId &&
    previousProps.sidebarVisits.diagram.getVisitRenderId ===
      nextProps.sidebarVisits.diagram.getVisitRenderId &&
    previousProps.sidebarVisits.diagram.isVisitLocked ===
      nextProps.sidebarVisits.diagram.isVisitLocked &&
    previousProps.sidebarVisits.diagram.selectVisit ===
      nextProps.sidebarVisits.diagram.selectVisit &&
    previousProps.sidebarVisits.diagram.updateVisit ===
      nextProps.sidebarVisits.diagram.updateVisit &&
    previousProps.sidebarVisits.diagram.dentistOptions ===
      nextProps.sidebarVisits.diagram.dentistOptions &&
    previousProps.sidebarVisits.diagram.branchOptions ===
      nextProps.sidebarVisits.diagram.branchOptions &&
    previousProps.sidebarVisits.diagram.isLoading ===
      nextProps.sidebarVisits.diagram.isLoading &&
    previousProps.sidebarVisits.sidebarListItems ===
      nextProps.sidebarVisits.sidebarListItems &&
    previousProps.sidebarVisits.handlePayInvoice ===
      nextProps.sidebarVisits.handlePayInvoice &&
    previousProps.sidebarVisits.handlePayTreatmentPlanInvoice ===
      nextProps.sidebarVisits.handlePayTreatmentPlanInvoice &&
    previousProps.sidebarVisits.prefetchInvoice ===
      nextProps.sidebarVisits.prefetchInvoice &&
    previousProps.sidebarVisits.prefetchTreatmentPlanInvoice ===
      nextProps.sidebarVisits.prefetchTreatmentPlanInvoice &&
    previousProps.sidebarVisits.handleGoToCalendar ===
      nextProps.sidebarVisits.handleGoToCalendar &&
    previousProps.sidebarVisits.handleGoToPatientInformation ===
      nextProps.sidebarVisits.handleGoToPatientInformation &&
    previousProps.sidebarVisits.useVisits ===
      nextProps.sidebarVisits.useVisits &&
    previousProps.sidebarVisits.visitRefs ===
      nextProps.sidebarVisits.visitRefs &&
    previousProps.sidebarVisits.handleRequestDelete ===
      nextProps.sidebarVisits.handleRequestDelete &&
    previousProps.sidebarVisits.handleRequestDeleteTreatmentPlan ===
      nextProps.sidebarVisits.handleRequestDeleteTreatmentPlan &&
    previousProps.sidebarVisits.canDeleteVisit ===
      nextProps.sidebarVisits.canDeleteVisit &&
    previousProps.sidebarVisits.canDeleteTreatmentPlan ===
      nextProps.sidebarVisits.canDeleteTreatmentPlan &&
    previousProps.sidebarVisits.canPayInvoice ===
      nextProps.sidebarVisits.canPayInvoice &&
    previousProps.sidebarVisits.collapsedTreatmentPlanIds ===
      nextProps.sidebarVisits.collapsedTreatmentPlanIds &&
    previousProps.sidebarVisits.toggleTreatmentPlanCollapsed ===
      nextProps.sidebarVisits.toggleTreatmentPlanCollapsed &&
    previousProps.sidebarVisits.createVisitInTreatmentPlan ===
      nextProps.sidebarVisits.createVisitInTreatmentPlan &&
    previousProps.sidebarVisits.createTreatmentPlanFromVisit ===
      nextProps.sidebarVisits.createTreatmentPlanFromVisit &&
    previousProps.sidebarVisits.canCreateTreatmentPlanFromVisit ===
      nextProps.sidebarVisits.canCreateTreatmentPlanFromVisit &&
    previousProps.sidebarVisits.isCreatingTreatmentPlanFromVisit ===
      nextProps.sidebarVisits.isCreatingTreatmentPlanFromVisit &&
    previousProps.sidebarVisits.isTreatmentPlansLoading ===
      nextProps.sidebarVisits.isTreatmentPlansLoading &&
    previousProps.sidebarVisits.visitEntranceIds ===
      nextProps.sidebarVisits.visitEntranceIds &&
    previousProps.stockItemsMap === nextProps.stockItemsMap &&
    previousProps.onSelectStockItem === nextProps.onSelectStockItem &&
    previousProps.onRemoveStockItem === nextProps.onRemoveStockItem &&
    previousProps.onUpdateStockItemQuantity ===
      nextProps.onUpdateStockItemQuantity
  );
}

export const VisitsListContent = memo(
  VisitsListContentComponent,
  areVisitsListContentPropsEqual
);
