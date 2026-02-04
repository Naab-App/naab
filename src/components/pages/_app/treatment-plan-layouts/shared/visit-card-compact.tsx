import { useMemo } from 'react';

import {
  CalendarIcon,
  CaretDownIcon,
  CaretUpIcon,
  ToothIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';
import { cn } from '@/utils/common';

interface VisitCardCompactProps {
  index: number;
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
  isFirst: boolean;
  isLast: boolean;
  isSelected?: boolean;
  onClick?: () => void;
}

export function VisitCardCompact(props: VisitCardCompactProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;
  const index = props.index;

  const visitTitle = tp.form.watch(`visits.${index}.name`) ?? '';
  const scheduledDateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
  const price = tp.form.watch(`visits.${index}.price`);
  const teethDataRaw = tp.form.watch(`visits.${index}.teethData`);

  const teethCount = useMemo(() => {
    const teethData = (teethDataRaw ?? {}) as Record<
      string,
      { toothNumber: number; status?: string; comment?: string }
    >;
    return Object.keys(teethData).length;
  }, [teethDataRaw]);

  const cardTitle = visitTitle.trim()
    ? `${index + 1}. ${visitTitle}`
    : t('treatmentPlanPage.visitNumber', { number: index + 1 });

  return (
    <Card
      className={cn(
        'p-3 cursor-pointer transition-all hover:bg-background-surface',
        props.isSelected && 'ring-2 ring-primary bg-primary/5'
      )}
      onClick={props.onClick}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 min-w-0">
          <TruncateText
            as="p"
            className="text-sm font-medium text-text-primary"
          >
            {cardTitle}
          </TruncateText>
          <div className="flex items-center gap-2 mt-1 text-xs text-text-secondary">
            {scheduledDateTime && (
              <span className="flex items-center gap-1">
                <CalendarIcon size={12} weight="regular" />
                {scheduledDateTime.toLocaleDateString(
                  i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                  { month: 'short', day: 'numeric' }
                )}
              </span>
            )}
            {teethCount > 0 && (
              <span className="flex items-center gap-1">
                <ToothIcon size={12} weight="regular" />
                {teethCount}
              </span>
            )}
            {price !== undefined && price !== null && price > 0 && (
              <span className="font-medium">₪{price.toLocaleString()}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="p-1.5 h-auto"
            disabled={props.isFirst}
            onClick={(e) => {
              e.stopPropagation();
              tp.moveVisit(index, index - 1);
            }}
          >
            <CaretUpIcon
              size={14}
              weight="bold"
              className="text-text-tertiary"
            />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="p-1.5 h-auto"
            disabled={props.isLast}
            onClick={(e) => {
              e.stopPropagation();
              tp.moveVisit(index, index + 1);
            }}
          >
            <CaretDownIcon
              size={14}
              weight="bold"
              className="text-text-tertiary"
            />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="p-1.5 h-auto text-error hover:text-error hover:bg-error/10"
            onClick={(e) => {
              e.stopPropagation();
              tp.removeVisit(index);
            }}
          >
            <TrashIcon size={14} weight="regular" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
