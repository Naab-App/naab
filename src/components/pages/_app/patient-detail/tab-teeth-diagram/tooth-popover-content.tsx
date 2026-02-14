import { CircleNotchIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import { ToothPopoverSectionHeader } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-section-header';
import { ToothPopoverTreatmentRow } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-treatment-row';
import { Input } from '@/components/ui/input';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useToothPopoverContent } from '@/hooks/pages/_app/patient-detail/tooth-popover-content';

interface ToothPopoverContentProps {
  toothNumber: number;
  diagram: TeethDiagramHook;
  t: (key: string) => string;
}

export function ToothPopoverContent(props: ToothPopoverContentProps) {
  const toothPopoverContent = useToothPopoverContent({
    toothNumber: props.toothNumber,
    diagram: props.diagram
  });

  const isLocked = props.diagram.isSelectedVisitLocked;

  return (
    <div className="flex max-h-[min(400px,calc(100vh-300px))] w-full flex-col overflow-hidden">
      <div className="shrink-0 px-3 pb-1 pt-3">
        <Input
          value={toothPopoverContent.search}
          onChange={(e) => toothPopoverContent.setSearch(e.target.value)}
          placeholder={props.t('teethDiagram.searchTreatments')}
          prefixIcon={
            toothPopoverContent.isSearching ? (
              <CircleNotchIcon className="size-4 animate-spin" />
            ) : (
              <MagnifyingGlassIcon className="size-4" />
            )
          }
        />
      </div>
      {toothPopoverContent.hasResults ? (
        <div
          ref={toothPopoverContent.setScrollElement}
          onWheel={(e) => e.stopPropagation()}
          className="flex-1 min-h-0 overflow-auto overscroll-contain pb-3 px-3"
        >
          <div
            className="relative w-full"
            style={{
              height: `${toothPopoverContent.virtualizer.getTotalSize()}px`
            }}
          >
            {toothPopoverContent.virtualizer
              .getVirtualItems()
              .map((virtualItem) => {
                const listItem =
                  toothPopoverContent.listItems[virtualItem.index];
                const itemStyle = {
                  height: `${virtualItem.size}px`,
                  transform: `translateY(${virtualItem.start}px)`
                };

                if (listItem.type === 'section') {
                  return (
                    <ToothPopoverSectionHeader
                      key={listItem.key}
                      label={
                        listItem.label === 'added'
                          ? props.t('teethDiagram.addedTreatments')
                          : props.t('teethDiagram.availableTreatments')
                      }
                      style={itemStyle}
                    />
                  );
                }

                return (
                  <ToothPopoverTreatmentRow
                    key={
                      listItem.data.isAdded
                        ? `added-${listItem.data.id}`
                        : listItem.data.id
                    }
                    treatment={listItem.data}
                    style={itemStyle}
                    onToggle={toothPopoverContent.handleToggleTreatment}
                    isLocked={isLocked}
                  />
                );
              })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-8">
          <MagnifyingGlassIcon
            className="size-5 text-text-tertiary"
            weight="regular"
          />
          <span className="text-sm text-text-tertiary">
            {props.t('teethDiagram.noTreatmentsFound')}
          </span>
        </div>
      )}
    </div>
  );
}
