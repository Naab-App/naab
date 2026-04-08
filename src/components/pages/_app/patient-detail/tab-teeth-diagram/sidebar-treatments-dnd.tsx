import { memo } from 'react';
import {
  InfoIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PillIcon,
  PlusIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AddTreatmentDialog } from '@/components/dialogts/pages/_app/treatments/add-treatment-dialog';
import { DraggableTreatmentCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { SidebarLoadingOverlay } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-loading-overlay';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useStandaloneAddTreatmentDialog } from '@/hooks/pages/_app/patient-detail/standalone-add-treatment-dialog';
import type {
  PriceOverrideState,
  TeethDiagramHook
} from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';
import { parseNumeric } from '@/utils/common/currency';

type SidebarTreatmentCatalogItem = TeethDiagramHook['filteredCatalog'][number];

export interface SidebarTreatmentsDndDiagram {
  selectedVisitId: string | null;
  catalogSearch: string;
  setCatalogSearch: (value: string) => void;
  treatmentsCatalog: SidebarTreatmentCatalogItem[];
  filteredCatalog: SidebarTreatmentCatalogItem[];
  isCatalogFiltering: boolean;
  priceOverridesKey: string;
  priceOverridesSize: number;
  getOverriddenPrice: (treatmentId: string) => number | undefined;
  openPriceOverrideDialog: (state: PriceOverrideState) => void;
  canOpenPriceOverride: boolean;
}

interface SidebarTreatmentsDndProps {
  diagram: SidebarTreatmentsDndDiagram;
  layout?: 'default' | 'figma-panel';
}

function SidebarTreatmentsDndComponent(props: SidebarTreatmentsDndProps) {
  const { diagram, layout = 'default' } = props;
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();
  const canUpdateTreatments = hasPermission(PERMISSIONS.MY_VISITS_UPDATE);
  const standaloneAddTreatmentDialog = useStandaloneAddTreatmentDialog();

  const isCatalogEmpty = diagram.treatmentsCatalog.length === 0;
  const isFilteredCatalogEmpty = diagram.filteredCatalog.length === 0;
  const isFigmaPanel = layout === 'figma-panel';

  const catalogSearchAndList = (
    <>
      <div
        className={
          isFigmaPanel
            ? 'flex shrink-0 flex-col gap-1 px-4 pt-4'
            : 'border-b border-border-default px-3 py-3'
        }
      >
        <div
          className={cn(
            'flex w-full min-w-0 gap-2',
            isFigmaPanel && 'items-stretch'
          )}
        >
          <Input
            value={diagram.catalogSearch}
            onChange={(event) => diagram.setCatalogSearch(event.target.value)}
            placeholder={t('teethDiagram.searchTreatments')}
            aria-label={t('teethDiagram.searchTreatments')}
            size="md"
            prefixIcon={
              <MagnifyingGlassIcon
                className="size-4 text-text-secondary"
                weight="regular"
                aria-hidden="true"
              />
            }
            className={cn('min-w-0 flex-1', isFigmaPanel && 'rounded-lg')}
          />
          {isFigmaPanel ? (
            <button
              type="button"
              className={cn(
                'flex size-9 shrink-0 cursor-pointer items-center justify-center',
                'border border-border-default bg-background-base',
                'rounded-lg',
                'transition-colors duration-150',
                'hover:border-secondary-foreground hover:bg-secondary-hover',
                'focus-visible:border-border-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-default/50',
                '[&:not(:focus-visible)]:hover:border-border-default'
              )}
              onClick={standaloneAddTreatmentDialog.openCreateDialog}
              aria-label={t('teethDiagram.addTreatment')}
            >
              <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
            </button>
          ) : null}
        </div>
        {isFigmaPanel ? (
          <div className="flex w-full items-center gap-1 pb-0">
            <InfoIcon
              className="size-4 shrink-0 text-[#6a7282]"
              aria-hidden="true"
            />
            <p
              className="min-w-0 flex-1 text-xs leading-5 text-[#6a7282] dark:text-text-tertiary"
              dir="auto"
            >
              {t('teethDiagram.catalogDragHint')}
            </p>
          </div>
        ) : null}
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden mt-2">
        <SidebarLoadingOverlay visible={diagram.isCatalogFiltering} />
        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto hide-scrollbar',
            isFigmaPanel
              ? cn(
                  'flex flex-col gap-2 px-4 pb-4',
                  isFilteredCatalogEmpty && 'min-h-full justify-center'
                )
              : cn(
                  'grid max-2xl:grid-cols-1 grid-cols-2 gap-3 p-2.5',
                  isFilteredCatalogEmpty
                    ? 'min-h-full place-content-center'
                    : 'items-start content-start'
                )
          )}
        >
          {diagram.filteredCatalog.map((treatment) => {
            const isOptimisticTreatment = treatment.id.startsWith(
              'optimistic-treatment-'
            );

            const card = (
              <DraggableTreatmentCard
                layout={isFigmaPanel ? 'figma-row' : 'card'}
                treatment={{
                  id: treatment.id,
                  name: treatment.name,
                  color: treatment.color,
                  code: treatment.code,
                  price: parseNumeric(treatment.price)
                }}
                overriddenPrice={diagram.getOverriddenPrice(treatment.id)}
                disabled={isOptimisticTreatment}
                onClickCard={() => {
                  if (!diagram.canOpenPriceOverride || isOptimisticTreatment)
                    return;

                  diagram.openPriceOverrideDialog({
                    treatmentId: treatment.id,
                    treatmentName: treatment.name,
                    originalPrice: parseNumeric(treatment.price),
                    overriddenPrice:
                      diagram.getOverriddenPrice(treatment.id) ?? null
                  });
                }}
              />
            );

            if (!canUpdateTreatments || isOptimisticTreatment) {
              return (
                <div
                  key={treatment.id}
                  className={
                    isFigmaPanel ? 'w-full min-w-0 max-w-full' : undefined
                  }
                >
                  {card}
                </div>
              );
            }

            return (
              <ContextMenu key={treatment.id}>
                <ContextMenuTrigger asChild>{card}</ContextMenuTrigger>
                <ContextMenuContent className="min-w-44">
                  <ContextMenuItem
                    icon={
                      <PencilSimpleIcon
                        className="text-text-primary"
                        weight="bold"
                        aria-hidden
                      />
                    }
                    onSelect={() => {
                      const isActive = treatment.isActive ?? true;
                      standaloneAddTreatmentDialog.openEditDialog({
                        id: treatment.id,
                        name: treatment.name,
                        price: parseNumeric(treatment.price),
                        color: treatment.color,
                        isActive,
                        status: isActive ? 'active' : 'inactive'
                      });
                    }}
                  >
                    {t('common.edit')}
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            );
          })}
          {isFilteredCatalogEmpty && (
            <div
              className={cn(
                'flex items-center justify-center py-8',
                !isFigmaPanel && 'col-span-2'
              )}
            >
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <PillIcon
                      className="size-5"
                      weight="duotone"
                      aria-hidden="true"
                    />
                  </EmptyMedia>
                  <EmptyTitle>{t('teethDiagram.noTreatmentsFound')}</EmptyTitle>
                  <EmptyDescription>
                    {isCatalogEmpty
                      ? t('teethDiagram.noTreatmentsInCatalogDescription')
                      : t('teethDiagram.noTreatmentsSearchDescription')}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          )}
        </div>
      </div>
    </>
  );

  return (
    <>
      {isFigmaPanel ? (
        <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden rounded-md bg-background-base">
          {catalogSearchAndList}
        </div>
      ) : (
        <div className="flex max-2xl:w-60 w-96 shrink-0 flex-col m-2.5 border border-border-default rounded-lg bg-background-base overflow-hidden">
          {catalogSearchAndList}
        </div>
      )}
      <AddTreatmentDialog addTreatmentDialog={standaloneAddTreatmentDialog} />
    </>
  );
}

function areSidebarTreatmentsDndPropsEqual(
  previousProps: SidebarTreatmentsDndProps,
  nextProps: SidebarTreatmentsDndProps
): boolean {
  return (
    previousProps.layout === nextProps.layout &&
    previousProps.diagram.selectedVisitId ===
      nextProps.diagram.selectedVisitId &&
    previousProps.diagram.canOpenPriceOverride ===
      nextProps.diagram.canOpenPriceOverride &&
    previousProps.diagram.catalogSearch === nextProps.diagram.catalogSearch &&
    previousProps.diagram.filteredCatalog ===
      nextProps.diagram.filteredCatalog &&
    previousProps.diagram.treatmentsCatalog ===
      nextProps.diagram.treatmentsCatalog &&
    previousProps.diagram.isCatalogFiltering ===
      nextProps.diagram.isCatalogFiltering &&
    previousProps.diagram.priceOverridesKey ===
      nextProps.diagram.priceOverridesKey
  );
}

export const SidebarTreatmentsDnd = memo(
  SidebarTreatmentsDndComponent,
  areSidebarTreatmentsDndPropsEqual
);
