import { useMemo } from 'react';

import {
  CalendarBlankIcon,
  CaretDownIcon,
  CheckCircleIcon,
  ClockIcon,
  PlusIcon,
  TrashIcon,
  UserIcon,
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import type { VisitResponse } from '@/api/visits/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn, formatCurrency } from '@/utils/common';

interface SidebarVisitsProps {
  diagram: TeethDiagramHook;
}

const STATUS_CONFIG = {
  draft: { icon: ClockIcon, variant: 'secondary' as const },
  scheduled: { icon: CalendarBlankIcon, variant: 'secondary' as const },
  in_progress: { icon: ClockIcon, variant: 'default' as const },
  completed: { icon: CheckCircleIcon, variant: 'default' as const },
  cancelled: { icon: ClockIcon, variant: 'destructive' as const },
} as const;

function formatVisitDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function VisitCard(props: {
  visit: VisitResponse;
  isSelected: boolean;
  isExpanded: boolean;
  onSelect: () => void;
  onDelete: () => void;
  t: ReturnType<typeof import('react-i18next').useTranslation>['t'];
}) {
  const { visit, isSelected, isExpanded } = props;
  const config = STATUS_CONFIG[visit.status] ?? STATUS_CONFIG.draft;
  const StatusIcon = config.icon;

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
        'group relative rounded-lg border px-3 py-2.5 cursor-pointer transition-colors duration-150',
        isSelected
          ? 'border-primary/40 bg-primary/5'
          : 'border-border-default/60 bg-background-default hover:border-border-default'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Badge variant={config.variant} className="text-[10px] px-1.5 py-0 shrink-0">
            <StatusIcon className="size-3" weight="bold" />
            {props.t(`teethDiagram.visitStatus.${visit.status}`, visit.status)}
          </Badge>
          {visit.scheduledAt && (
            <span className="text-xs text-text-secondary truncate">
              {formatVisitDate(visit.scheduledAt)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {visit.status === 'draft' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                props.onDelete();
              }}
              className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-text-tertiary hover:text-error transition-all duration-150"
            >
              <TrashIcon className="size-3.5" />
            </button>
          )}
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.15 }}
          >
            <CaretDownIcon className="size-3.5 text-text-tertiary" />
          </motion.div>
        </div>
      </div>
      {visit.dentistName && (
        <div className="flex items-center gap-1.5 mt-1.5 text-xs text-text-tertiary">
          <UserIcon className="size-3" />
          <span className="truncate">{visit.dentistName}</span>
        </div>
      )}
      <AnimatePresence initial={false}>
        {isExpanded && visit.toothTreatments.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="mt-2 pt-2 border-t border-border-default/40 space-y-1">
              {visit.toothTreatments.map((tt) => (
                <div key={tt.id} className="flex items-center gap-2 text-xs text-text-secondary">
                  <span
                    className="size-2 rounded-full shrink-0"
                    style={{ backgroundColor: tt.treatmentColor }}
                  />
                  <span className="font-mono text-text-tertiary">#{tt.toothNumber}</span>
                  <span className="truncate">{tt.treatmentName}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-center justify-between mt-1.5">
        <span className="text-[10px] text-text-tertiary">
          {visit.toothTreatments.length} {props.t('teethDiagram.treatments', 'treatments')}
        </span>
        <span className="text-xs font-medium text-text-primary tabular-nums">
          {formatCurrency(visit.totalPrice)}
        </span>
      </div>
    </div>
  );
}

export function SidebarVisits(props: SidebarVisitsProps) {
  const { t } = useTranslation();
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
              <CalendarBlankIcon className="size-8 text-text-tertiary/50 mb-2" weight="duotone" />
              <p className="text-xs text-text-tertiary">
                {t('teethDiagram.noVisits', 'No visits yet')}
              </p>
              <p className="text-[10px] text-text-tertiary/60 mt-1">
                {t('teethDiagram.dropToCreate', 'Drop a treatment on a tooth to start')}
              </p>
            </div>
          )}
          {sortedVisits.map((visit) => (
            <VisitCard
              key={visit.id}
              visit={visit}
              isSelected={diagram.selectedVisitId === visit.id}
              isExpanded={diagram.selectedVisitId === visit.id}
              onSelect={() =>
                diagram.selectVisit(
                  diagram.selectedVisitId === visit.id ? null : visit.id
                )
              }
              onDelete={() => diagram.deleteVisit(visit.id)}
              t={t}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
