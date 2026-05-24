import { memo } from 'react';
import type { SidebarTreatmentsDndDiagram } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';
import {
  InfoIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PillIcon,
  PlusIcon
} from '@phosphor-icons/react';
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
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import {
  type SidebarTreatmentCatalogRow,
  useSidebarTreatmentsDnd
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';
import { cn } from '@/utils/common/cn';

export type { SidebarTreatmentsDndDiagram } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';

interface SidebarTreatmentsDndProps {
  diagram: SidebarTreatmentsDndDiagram;
  layout?: 'default' | 'figma-panel';
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
}

interface SidebarTreatmentCatalogItemProps {
  row: SidebarTreatmentCatalogRow;
  layout: 'default' | 'figma-panel';
  editLabel: string;
}

function SidebarTreatmentCatalogItem(props: SidebarTreatmentCatalogItemProps) {
  const cardLayout = props.layout === 'figma-panel' ? 'figma-row' : 'card';
  const wrapperClassName =
    props.layout === 'figma-panel' ? 'w-full min-w-0 shrink-0' : undefined;

  const card = (
    <DraggableTreatmentCard
      layout={cardLayout}
      treatment={props.row.treatment}
      overriddenPrice={props.row.overriddenPrice}
      disabled={props.row.disabled}
      onClickCard={props.row.onClickCard}
    />
  );

  if (!props.row.showContextMenu) {
    return <div className={wrapperClassName}>{card}</div>;
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{card}</ContextMenuTrigger>
      <ContextMenuContent className="min-w-44">
        <ContextMenuItem
          icon={
            <PencilSimpleIcon className="text-text-primary" weight="bold" />
          }
          onSelect={props.row.onEdit}
        >
          {props.editLabel}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

interface SidebarTreatmentsCatalogEmptyProps {
  title: string;
  description: string;
  isFigmaPanel: boolean;
}

function SidebarTreatmentsCatalogEmpty(
  props: SidebarTreatmentsCatalogEmptyProps
) {
  return (
    <div
      className={cn(
        'flex items-center justify-center py-8',
        !props.isFigmaPanel && 'col-span-2'
      )}
    >
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PillIcon className="size-5" weight="duotone" />
          </EmptyMedia>
          <EmptyTitle>{props.title}</EmptyTitle>
          <EmptyDescription>{props.description}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
}

function SidebarTreatmentsDndComponent(props: SidebarTreatmentsDndProps) {
  const sidebar = useSidebarTreatmentsDnd(props);
  const layout = props.layout ?? 'default';

  const catalogSearchAndList = (
    <>
      <div
        className={
          sidebar.isFigmaPanel
            ? 'flex shrink-0 flex-col gap-1 px-4 pt-4'
            : 'border-b border-border-default px-3 py-3'
        }
      >
        <div
          className={cn(
            'flex w-full min-w-0 gap-2',
            sidebar.isFigmaPanel && 'items-stretch'
          )}
        >
          <Input
            value={sidebar.catalogSearch}
            onChange={(event) =>
              sidebar.onCatalogSearchChange(event.target.value)
            }
            placeholder={sidebar.searchPlaceholder}
            size="md"
            prefixIcon={
              <MagnifyingGlassIcon
                className="size-4 text-text-secondary"
                weight="regular"
              />
            }
            className={cn(
              'min-w-0 flex-1',
              sidebar.isFigmaPanel && 'rounded-lg'
            )}
          />
          {sidebar.canCreateTreatments ? (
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
              onClick={sidebar.onOpenCreateDialog}
            >
              <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
            </button>
          ) : null}
        </div>
        {sidebar.isFigmaPanel ? (
          <div className="flex w-full items-center gap-1 pb-0">
            <InfoIcon className="size-4 shrink-0 text-[#6a7282]" />
            <p
              className="min-w-0 flex-1 text-xs leading-5 text-text-tertiary"
              dir="auto"
            >
              {sidebar.catalogDragHint}
            </p>
          </div>
        ) : null}
      </div>
      <div className="relative mt-2 flex min-h-0 flex-1 flex-col overflow-hidden">
        <SidebarLoadingOverlay visible={sidebar.isCatalogFiltering} />
        <div
          className={cn(
            'hide-scrollbar min-h-0 flex-1 overflow-y-auto',
            sidebar.isFigmaPanel
              ? cn(
                  'px-4 pb-4',
                  sidebar.isFilteredCatalogEmpty
                    ? 'flex min-h-full flex-col justify-center'
                    : 'space-y-2'
                )
              : cn(
                  'grid max-2xl:grid-cols-1 grid-cols-2 gap-3 p-2.5',
                  sidebar.isFilteredCatalogEmpty
                    ? 'min-h-full place-content-center'
                    : 'items-start content-start'
                )
          )}
        >
          {sidebar.catalogRows.map((row) => (
            <SidebarTreatmentCatalogItem
              key={row.id}
              row={row}
              layout={layout}
              editLabel={sidebar.editLabel}
            />
          ))}
          {sidebar.isFilteredCatalogEmpty ? (
            <SidebarTreatmentsCatalogEmpty
              title={sidebar.emptyTitle}
              description={sidebar.emptyDescription}
              isFigmaPanel={sidebar.isFigmaPanel}
            />
          ) : null}
        </div>
      </div>
    </>
  );

  return (
    <>
      {sidebar.isFigmaPanel ? (
        <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden rounded-md bg-background-base">
          {catalogSearchAndList}
        </div>
      ) : (
        <div className="m-2.5 flex w-96 max-2xl:w-60 shrink-0 flex-col overflow-hidden rounded-lg border border-border-default bg-background-base">
          {catalogSearchAndList}
        </div>
      )}
    </>
  );
}

function areSidebarTreatmentsDndPropsEqual(
  previousProps: SidebarTreatmentsDndProps,
  nextProps: SidebarTreatmentsDndProps
): boolean {
  return (
    previousProps.layout === nextProps.layout &&
    previousProps.diagram === nextProps.diagram &&
    previousProps.standaloneTreatmentDialog ===
      nextProps.standaloneTreatmentDialog
  );
}

export const SidebarTreatmentsDnd = memo(
  SidebarTreatmentsDndComponent,
  areSidebarTreatmentsDndPropsEqual
);
