import {
  CheckCircleIcon,
  CircleNotchIcon,
  MagnifyingGlassIcon,
  MinusCircleIcon,
  PlusCircleIcon
} from '@phosphor-icons/react';

import { Input } from '@/components/ui/input';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import {
  type TreatmentItem,
  useToothPopoverContent
} from '@/hooks/pages/_app/patient-detail/tooth-popover-content';
import { cn, formatCurrency } from '@/utils/common';

interface ToothPopoverContentProps {
  toothNumber: number;
  diagram: TeethDiagramHook;
  t: (key: string, fallback?: string) => string;
}

interface TreatmentRowProps {
  treatment: TreatmentItem;
  style: React.CSSProperties;
  onToggle: (treatment: TreatmentItem) => void;
  isLocked: boolean;
}

interface SectionHeaderProps {
  label: string;
  style: React.CSSProperties;
}

function SectionHeader(props: SectionHeaderProps) {
  return (
    <div
      className="absolute start-0 top-0 flex w-full items-center gap-2 px-1 pb-1 pt-2"
      style={props.style}
    >
      <span className="text-xs font-semibold tracking-wide text-text-tertiary">
        {props.label}
      </span>
      <div className="h-px flex-1 bg-border-default" />
    </div>
  );
}

function TreatmentRow(props: TreatmentRowProps) {
  const { isLocked } = props;

  if (isLocked) {
    return (
      <div
        style={props.style}
        className={cn(
          'absolute start-0 top-0 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start',
          props.treatment.isAdded ? 'bg-primary/5' : ''
        )}
      >
        {props.treatment.isAdded && (
          <CheckCircleIcon
            className="size-5 shrink-0 text-primary"
            weight="fill"
          />
        )}
        <span
          className="size-2.5 shrink-0 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: props.treatment.color }}
        />
        <span
          className={cn(
            'flex-1 truncate text-sm',
            props.treatment.isAdded
              ? 'font-medium text-text-primary'
              : 'text-text-secondary'
          )}
        >
          {props.treatment.name}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
          {formatCurrency(props.treatment.price)}
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => props.onToggle(props.treatment)}
      style={props.style}
      className={cn(
        'absolute start-0 top-0 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-start group transition-colors duration-100',
        props.treatment.isAdded
          ? 'bg-primary/5 hover:bg-error/5'
          : 'hover:bg-primary/5'
      )}
    >
      {props.treatment.isAdded ? (
        <>
          <CheckCircleIcon
            className="size-5 shrink-0 text-primary group-hover:hidden"
            weight="fill"
          />
          <MinusCircleIcon
            className="hidden size-5 shrink-0 text-error group-hover:block"
            weight="fill"
          />
        </>
      ) : (
        <PlusCircleIcon
          className="size-5 shrink-0 text-text-tertiary transition-colors duration-100 group-hover:text-primary"
          weight="regular"
        />
      )}
      <span
        className="size-2.5 shrink-0 rounded-full ring-1 ring-black/5"
        style={{ backgroundColor: props.treatment.color }}
      />
      <span
        className={cn(
          'flex-1 truncate text-sm transition-colors duration-100',
          props.treatment.isAdded
            ? 'font-medium text-text-primary'
            : 'text-text-secondary group-hover:text-text-primary'
        )}
      >
        {props.treatment.name}
      </span>
      <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
        {formatCurrency(props.treatment.price)}
      </span>
    </button>
  );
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
          placeholder={props.t(
            'teethDiagram.searchTreatments',
            'Search treatments...'
          )}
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
                    <SectionHeader
                      key={listItem.key}
                      label={
                        listItem.label === 'added'
                          ? props.t('teethDiagram.addedTreatments', 'Added')
                          : props.t(
                              'teethDiagram.availableTreatments',
                              'Available'
                            )
                      }
                      style={itemStyle}
                    />
                  );
                }

                return (
                  <TreatmentRow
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
            {props.t('teethDiagram.noTreatmentsFound', 'No treatments found')}
          </span>
        </div>
      )}
    </div>
  );
}
