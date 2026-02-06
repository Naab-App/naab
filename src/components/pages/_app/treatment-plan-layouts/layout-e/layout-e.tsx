import { useMemo, useState } from 'react';

import {
  ArrowLeftIcon,
  CalendarBlankIcon,
  PlusIcon,
  ToothIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { VisitCardExpanded, VisitsSummaryFooter } from '../shared';
import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormControl, FormField, FormItem } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';
import { cn } from '@/utils/common';

interface LayoutEProps {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}

interface VisitGroup {
  date: Date | null;
  label: string;
  visits: {
    index: number;
    visit: UseTreatmentPlanLayoutsDemoHook['visits'][number];
  }[];
}

export function LayoutE(props: LayoutEProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;
  const patientName =
    `${tp.patientData.firstName} ${tp.patientData.lastName}`.trim();
  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const locale = i18n.language === 'ar' ? ar : enUS;


  const visitGroups = useMemo(() => {
    const scheduled: Map<string, VisitGroup> = new Map();
    const unscheduled: VisitGroup = {
      date: null,
      label: t('treatmentPlanPage.unscheduled'),
      visits: []
    };

    tp.visits.forEach((visit, index) => {
      const dateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
      if (dateTime) {
        const dateKey = format(dateTime, 'yyyy-MM-dd');
        if (!scheduled.has(dateKey)) {
          scheduled.set(dateKey, {
            date: dateTime,
            label: format(dateTime, 'EEEE, MMMM d', { locale }),
            visits: []
          });
        }
        scheduled.get(dateKey)!.visits.push({ index, visit });
      } else {
        unscheduled.visits.push({ index, visit });
      }
    });

    const sortedScheduled = Array.from(scheduled.values()).sort((a, b) => {
      if (!a.date || !b.date) return 0;
      return a.date.getTime() - b.date.getTime();
    });

    if (unscheduled.visits.length > 0) {
      sortedScheduled.push(unscheduled);
    }

    return sortedScheduled;
  }, [tp.visits, tp.form, t, locale]);

  return (
    <div className="flex flex-col h-full">
      { }
      <header className="flex items-center gap-4 px-6 py-4 border-b bg-background-base shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={tp.goBack}
          className="shrink-0"
        >
          <ArrowLeftIcon size={20} weight="regular" />
        </Button>
        <div className="flex-1 min-w-0">
          <TruncateText
            as="h1"
            className="text-lg font-semibold text-text-primary"
          >
            {pageTitle}
          </TruncateText>
          <TruncateText
            as="p"
            className="text-sm text-text-secondary"
          >
            {patientName}
          </TruncateText>
        </div>
        <Button type="submit" disabled={tp.isSubmitting} className="shrink-0">
          {tp.isSubmitting
            ? t('common.loading')
            : tp.isEditMode
              ? t('common.save')
              : t('treatmentPlanPage.create')}
        </Button>
      </header>

      { }
      <div className="px-6 py-3 border-b bg-background-surface/50">
        <div className="flex items-center gap-4 max-w-3xl mx-auto">
          <FormField
            name="name"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormControl>
                  <Input
                    placeholder={t('treatmentPlanPage.planNamePlaceholder')}
                    className="h-9"
                    {...field}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            name="branchId"
            render={({ field }) => (
              <FormItem className="w-48">
                <Select
                  value={field.value ?? ''}
                  onValueChange={field.onChange}
                  disabled={tp.isSubmitting}
                >
                  <FormControl>
                    <SelectTrigger className="h-9">
                      <SelectValue
                        placeholder={t('treatmentPlanPage.branchPlaceholder')}
                      />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {tp.branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
        </div>
      </div>

      { }
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-text-primary">
              {t('treatmentPlanLayouts.timeline.title')}
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={tp.addVisit}
            >
              <PlusIcon size={16} weight="bold" className="me-1.5" />
              {t('treatmentPlanPage.addVisit')}
            </Button>
          </div>

          { }
          <div className="relative">
            { }
            <div className="absolute start-4 top-0 bottom-0 w-px bg-border-default" />

            {visitGroups.map((group) => (
              <div key={group.label} className="relative mb-8 last:mb-0">
                { }
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className={cn(
                      'relative z-10 w-8 h-8 rounded-full flex items-center justify-center',
                      group.date
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-background-surface border-2 border-border-default text-text-tertiary'
                    )}
                  >
                    <CalendarBlankIcon size={16} weight="bold" />
                  </div>
                  <span
                    className={cn(
                      'text-sm font-semibold',
                      group.date ? 'text-text-primary' : 'text-text-secondary'
                    )}
                  >
                    {group.label}
                  </span>
                </div>

                { }
                <div className="flex flex-col gap-3 ms-11">
                  {group.visits.map(({ index, visit }) => (
                    <TimelineVisitCard
                      key={visit.id}
                      index={index}
                      treatmentPlan={tp}
                      isSelected={tp.selectedVisitIndex === index}
                      onClick={() => tp.selectVisit(index)}
                    />
                  ))}
                </div>
              </div>
            ))}

            { }
            <div className="relative">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={tp.addVisit}
                  className="relative z-10 w-8 h-8 rounded-full bg-background-surface border-2 border-dashed border-border-default text-text-tertiary hover:border-primary hover:text-primary transition-colors flex items-center justify-center"
                >
                  <PlusIcon size={16} weight="bold" />
                </button>
                <span className="text-sm text-text-secondary">
                  {t('treatmentPlanPage.addVisit')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      { }
      <VisitsSummaryFooter treatmentPlan={tp} isSticky />
    </div>
  );
}

interface TimelineVisitCardProps {
  index: number;
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
  isSelected: boolean;
  onClick: () => void;
}

function TimelineVisitCard(props: TimelineVisitCardProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;
  const index = props.index;
  const [isExpanded, setIsExpanded] = useState(false);

  const visitTitle = tp.form.watch(`visits.${index}.name`) ?? '';
  const scheduledDateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
  const price = tp.form.watch(`visits.${index}.price`);
  const teethData = (tp.form.watch(`visits.${index}.teethData`) ??
    {}) as Record<string, { toothNumber: number }>;
  const teethCount = Object.keys(teethData).length;

  const cardTitle = visitTitle.trim()
    ? visitTitle
    : t('treatmentPlanPage.visitNumber', { number: index + 1 });

  const dentist = tp.dentists.find(
    (d) => d.id === tp.form.watch(`visits.${index}.dentistId`)
  );

  if (isExpanded) {
    return (
      <Card className="ring-2 ring-primary">
        <div className="px-4 py-3 border-b bg-background-surface/50 flex items-center justify-between">
          <span className="text-sm font-medium text-text-primary">
            {t('treatmentPlanPage.visitNumber', { number: index + 1 })}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setIsExpanded(false)}
          >
            {t('common.done')}
          </Button>
        </div>
        <VisitCardExpanded
          index={index}
          treatmentPlan={tp}
          isFirst={index === 0}
          isLast={index === tp.visits.length - 1}
          showHeader={false}
        />
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        'cursor-pointer transition-all hover:bg-background-surface',
        props.isSelected && 'ring-1 ring-primary'
      )}
      onClick={() => setIsExpanded(true)}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <TruncateText
              as="p"
              className="text-sm font-medium text-text-primary"
            >
              {cardTitle}
            </TruncateText>
            <div className="flex items-center gap-3 mt-1 text-xs text-text-secondary">
              {scheduledDateTime && (
                <span>
                  {scheduledDateTime.toLocaleTimeString(
                    i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                    { hour: 'numeric', minute: '2-digit', hour12: true }
                  )}
                </span>
              )}
              {dentist && <span>{dentist.user?.name}</span>}
              {teethCount > 0 && (
                <span className="flex items-center gap-1">
                  <ToothIcon size={12} weight="regular" />
                  {teethCount}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm font-semibold text-text-primary">
              ₪{(price ?? 0).toLocaleString()}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="text-error hover:text-error hover:bg-error/10"
              onClick={(e) => {
                e.stopPropagation();
                tp.removeVisit(index);
              }}
            >
              <TrashIcon size={14} weight="regular" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
