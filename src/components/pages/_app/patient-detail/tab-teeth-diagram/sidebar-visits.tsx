import { memo, useMemo, useRef, useState } from 'react';

import {
  CalendarBlankIcon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  PackageIcon,
  PlusIcon,
  TrashIcon,
  UserIcon,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import type { VisitResponse } from '@/api/visits/types';
import { DateTimePicker } from '@/components/common/date-time-picker';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import type { VisitStockItem } from './tab-teeth-diagram';
import { cn, formatCurrency, formatDayMonth } from '@/utils/common';

interface SidebarVisitsProps {
  diagram: TeethDiagramHook;
  onAddStockItems?: (visitId: string) => void;
  stockItemsMap?: Record<string, VisitStockItem[]>;
}

const STATUS_CONFIG = {
  draft: { icon: ClockIcon, variant: 'secondary' as const },
  scheduled: { icon: CalendarBlankIcon, variant: 'secondary' as const },
  confirmed: { icon: CalendarBlankIcon, variant: 'default' as const },
  in_progress: { icon: ClockIcon, variant: 'default' as const },
  completed: { icon: CheckCircleIcon, variant: 'default' as const },
  cancelled: { icon: ClockIcon, variant: 'destructive' as const },
  no_show: { icon: ClockIcon, variant: 'warning' as const },
  late: { icon: ClockIcon, variant: 'warning' as const },
} as const;

type DentistOption = TeethDiagramHook['dentistOptions'][number];

const VisitCard = memo(function VisitCard(props: {
  visit: VisitResponse;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  onAddStockItems?: (visitId: string) => void;
  stockItems: VisitStockItem[];
  dentists: DentistOption[];
  t: ReturnType<typeof import('react-i18next').useTranslation>['t'];
  locale: string;
}) {
  const { visit, isSelected } = props;
  const config = STATUS_CONFIG[visit.status] ?? STATUS_CONFIG.draft;
  const StatusIcon = config.icon;
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isDentistPopoverOpen, setIsDentistPopoverOpen] = useState(false);
  const datePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const dateValue = useMemo(
    () => (visit.scheduledAt ? new Date(visit.scheduledAt) : null),
    [visit.scheduledAt]
  );

  const currentDentist = useMemo(
    () => props.dentists.find((d) => d.id === visit.dentistId),
    [props.dentists, visit.dentistId]
  );

  const handleDateChange = (date: Date | null) => {
    props.onUpdateVisit(visit.id, {
      scheduledAt: date ? date.toISOString() : null,
    });
  };

  const handleDentistSelect = (dentistId: string) => {
    props.onUpdateVisit(visit.id, { dentistId });
    setIsDentistPopoverOpen(false);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={props.onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          props.onSelect();
        }
      }}
      className={cn(
        'group relative w-full rounded-xl border px-4 py-4 text-start cursor-pointer transition-colors duration-150',
        isSelected
          ? 'border-primary/40 bg-primary/5'
          : 'border-border-default/60 bg-background-default hover:border-border-default'
      )}
    >
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <Button
            ref={datePickerTriggerRef}
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5 px-2.5 h-8 text-text-secondary hover:text-text-primary"
            onClick={(e) => {
              e.stopPropagation();
              setIsDatePickerOpen(true);
            }}
          >
            <CalendarIcon size={16} weight="duotone" className="shrink-0" />
            <span className="text-sm font-medium truncate">
              {visit.scheduledAt
                ? formatDayMonth(props.locale, visit.scheduledAt)
                : props.t('treatmentPlanPage.notScheduled')}
            </span>
          </Button>
          <Popover
            open={isDentistPopoverOpen}
            onOpenChange={setIsDentistPopoverOpen}
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 px-2.5 h-8 text-text-secondary hover:text-text-primary"
                onClick={(e) => e.stopPropagation()}
              >
                {currentDentist ? (
                  <>
                    <UserAvatar
                      name={currentDentist.user.name}
                      imageUrl={currentDentist.user.image}
                      size="xs"
                      className="size-5"
                    />
                    <span className="text-sm font-medium truncate max-w-24">
                      {currentDentist.user.name}
                    </span>
                  </>
                ) : (
                  <>
                    <UserIcon
                      size={16}
                      weight="duotone"
                      className="shrink-0"
                    />
                    <span className="text-sm font-medium truncate">
                      {visit.dentistName ?? props.t('common.unknownDoctor')}
                    </span>
                  </>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="p-1.5 w-56"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col gap-0.5">
                {props.dentists.map((dentist) => (
                  <button
                    key={dentist.id}
                    type="button"
                    className={cn(
                      'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-start transition-colors cursor-pointer',
                      'hover:bg-background-surface',
                      dentist.id === visit.dentistId && 'bg-primary/5'
                    )}
                    onClick={() => handleDentistSelect(dentist.id)}
                  >
                    <UserAvatar
                      name={dentist.user.name}
                      imageUrl={dentist.user.image}
                      size="sm"
                    />
                    <span className="text-sm font-medium text-text-primary flex-1 min-w-0 truncate">
                      {dentist.user.name}
                    </span>
                    {dentist.id === visit.dentistId && (
                      <CheckIcon
                        size={16}
                        weight="bold"
                        className="text-primary shrink-0"
                      />
                    )}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
        {visit.status === 'draft' && (
          <Button
            variant="ghost"
            size="equal"
            className="size-8 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
            onClick={(e) => {
              e.stopPropagation();
              props.onDelete();
            }}
          >
            <TrashIcon className="size-4.5 text-error" />
          </Button>
        )}
      </div>
      <DateTimePicker
        open={isDatePickerOpen}
        onOpenChange={setIsDatePickerOpen}
        value={dateValue}
        onChange={handleDateChange}
        triggerRef={datePickerTriggerRef}
      />
      {visit.toothTreatments.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {visit.toothTreatments.slice(0, 3).map((tt) => (
            <Badge
              key={tt.id}
              className="text-[13px] px-2.5 py-0.5 border"
              style={{
                backgroundColor: `${tt.treatmentColor}15`,
                borderColor: `${tt.treatmentColor}40`,
                color: tt.treatmentColor,
              }}
            >
              #{tt.toothNumber} {tt.treatmentName}
            </Badge>
          ))}
          {visit.toothTreatments.length > 3 && (
            <Badge className="text-[13px] px-2.5 py-0.5 border border-border-default/60 bg-background-surface text-text-tertiary">
              {props.t('common.andMore', {
                count: visit.toothTreatments.length - 3,
              })}
            </Badge>
          )}
        </div>
      )}
      <div className="mt-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-text-tertiary">
            <PackageIcon size={15} weight="duotone" className="shrink-0" />
            <span className="text-xs font-medium uppercase tracking-wider">
              {props.t('teethDiagram.usedItems')}
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5 h-7 px-2 text-text-tertiary hover:text-text-primary"
            onClick={(e) => {
              e.stopPropagation();
              props.onAddStockItems?.(visit.id);
            }}
          >
            <PlusIcon size={14} weight="bold" />
            <span className="text-xs font-medium">
              {props.t('teethDiagram.addItems')}
            </span>
          </Button>
        </div>
        {props.stockItems.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {props.stockItems.map((item) => (
              <Badge
                key={item.stockItemId}
                className="text-[13px] px-2.5 py-0.5 border border-border-default/60 bg-background-surface text-text-secondary"
              >
                {item.name}
                {item.quantity > 1 && (
                  <span className="text-text-tertiary ms-1">×{item.quantity}</span>
                )}
              </Badge>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-border-default/40">
        <Badge
          variant={config.variant}
          className="text-[13px] px-2.5 py-0.5"
        >
          <StatusIcon className="size-4" weight="bold" />
          {props.t(
            `teethDiagram.visitStatus.${visit.status}`,
            visit.status
          )}
        </Badge>
        <span className="text-base font-semibold text-text-primary tabular-nums">
          {formatCurrency(visit.totalPrice)}
        </span>
      </div>
    </div>
  );
});

export function SidebarVisits(props: SidebarVisitsProps) {
  const { t, i18n } = useTranslation();
  const { diagram } = props;

  const sortedVisits = useMemo(() => {
    return [...diagram.visits].sort((a, b) => {
      const dateA = a.scheduledAt ? new Date(a.scheduledAt).getTime() : 0;
      const dateB = b.scheduledAt ? new Date(b.scheduledAt).getTime() : 0;
      return dateB - dateA;
    });
  }, [diagram.visits]);

  return (
    <div className="flex flex-col w-90 shrink-0 bg-background-base">
      <div className="flex items-center justify-between px-3 py-3 border-b border-border-default/60">
        <h3 className="text-sm font-semibold text-text-primary">
          {t('teethDiagram.visits', 'Visits')}
        </h3>
        <Button
          variant="ghost"
          size="equal"
          className="size-7"
          onClick={diagram.createVisit}
          disabled={diagram.isCreatingVisit}
        >
          <PlusIcon className="size-4" weight="bold" />
        </Button>
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2 space-y-1.5">
          {sortedVisits.length === 0 && !diagram.isLoading && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CalendarBlankIcon
                className="size-8 text-text-tertiary/50 mb-2"
                weight="duotone"
              />
              <p className="text-xs text-text-tertiary">
                {t('teethDiagram.noVisits', 'No visits yet')}
              </p>
              <p className="text-[10px] text-text-tertiary/60 mt-1">
                {t(
                  'teethDiagram.dropToCreate',
                  'Drop a treatment on a tooth to start'
                )}
              </p>
            </div>
          )}
          {sortedVisits.map((visit) => (
            <VisitCard
              key={visit.id}
              visit={visit}
              isSelected={diagram.selectedVisitId === visit.id}
              onSelect={() =>
                diagram.selectVisit(
                  diagram.selectedVisitId === visit.id ? null : visit.id
                )
              }
              onDelete={() => diagram.deleteVisit(visit.id)}
              onUpdateVisit={diagram.updateVisit}
              onAddStockItems={props.onAddStockItems}
              stockItems={props.stockItemsMap?.[visit.id] ?? []}
              dentists={diagram.dentistOptions}
              t={t}
              locale={i18n.language}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
