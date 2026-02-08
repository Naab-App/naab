import { useMemo, useState } from 'react';

import { ArrowLeftIcon, PlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { VisitCardCompact, VisitsSummaryFooter } from '../shared';
import {
  TeethSchema,
  type ToothStatus
} from '@/components/common/teeth-schema';
import { TruncateText } from '@/components/common';
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';
import { cn } from '@/utils/common';

interface LayoutIProps {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}


const VISIT_COLORS = [
  { bg: 'bg-primary', text: 'text-primary' },
  { bg: 'bg-warning', text: 'text-warning' },
  { bg: 'bg-error', text: 'text-error' },
  { bg: 'bg-success', text: 'text-success' },
  { bg: 'bg-info', text: 'text-info' }
];

const STATUS_OPTIONS: {
  value: ToothStatus;
  tone: 'warning' | 'error';
  labelKey: string;
}[] = [
    {
      value: 'warning',
      tone: 'warning',
      labelKey: 'treatmentPlanPage.teethStatus.warning'
    },
    {
      value: 'danger',
      tone: 'error',
      labelKey: 'treatmentPlanPage.teethStatus.danger'
    }
  ];

const STATUS_ACTIVE_CLASSES: Record<'warning' | 'error', string> = {
  warning: 'bg-warning text-warning-foreground',
  error: 'bg-error text-error-foreground'
};

const STATUS_INACTIVE_CLASSES: Record<'warning' | 'error', string> = {
  warning:
    'bg-background-base text-text-secondary hover:text-warning hover:bg-warning/10',
  error:
    'bg-background-base text-text-secondary hover:text-error hover:bg-error/10'
};

export function LayoutI(props: LayoutIProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const patientName =
    `${tp.patientData.firstName} ${tp.patientData.lastName}`.trim();
  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const [openSections, setOpenSections] = useState<string[]>(['plan-details']);
  const [focusedTooth, setFocusedTooth] = useState<number | null>(null);

  const selectedVisitIndex = tp.selectedVisitIndex;
  const teethData = useMemo(() => {
    if (tp.visits.length === 0) return {};
    return (tp.form.watch(`visits.${selectedVisitIndex}.teethData`) ??
      {}) as Record<
        string,
        { toothNumber: number; status: ToothStatus; comment?: string }
      >;
  }, [tp.form, tp.visits.length, selectedVisitIndex]);

  const focusedToothData =
    focusedTooth !== null ? teethData[focusedTooth] : undefined;
  const hasFocus = focusedTooth !== null;


  const allTeethByVisit = useMemo(() => {
    return tp.visits.map((_, index) => {
      const visitTeethData = (tp.form.watch(`visits.${index}.teethData`) ??
        {}) as Record<string, { toothNumber: number }>;
      const visitName = tp.form.watch(`visits.${index}.name`) ?? '';
      return {
        index,
        name:
          visitName ||
          t('treatmentPlanPage.visitNumber', { number: index + 1 }),
        teeth: Object.values(visitTeethData).map((t) => t.toothNumber),
        color: VISIT_COLORS[index % VISIT_COLORS.length]
      };
    });
  }, [tp.visits, tp.form, t]);

  const setTeethData = (next: typeof teethData) => {
    tp.form.setValue(`visits.${selectedVisitIndex}.teethData`, next, {
      shouldDirty: true,
      shouldValidate: true
    });
  };

  const handleToothSelect = (toothNumber: number) => {
    const isAlreadySelected = teethData[toothNumber] !== undefined;
    if (isAlreadySelected) {
      setFocusedTooth(toothNumber);
    } else {
      const next = {
        ...teethData,
        [toothNumber]: { toothNumber, status: 'warning' as ToothStatus }
      };
      setTeethData(next);
      setFocusedTooth(toothNumber);
    }
  };

  const handleStatusClick = (status: ToothStatus) => {
    if (focusedTooth === null) return;
    if (focusedToothData?.status === status) {
      const next = { ...teethData };
      delete next[focusedTooth];
      setTeethData(next);
      const remaining = Object.values(next)
        .map((t) => t.toothNumber)
        .sort((a, b) => a - b);
      setFocusedTooth(remaining.length > 0 ? remaining[0] : null);
    } else {
      const next = {
        ...teethData,
        [focusedTooth]: { ...teethData[focusedTooth], status }
      };
      setTeethData(next);
    }
  };

  const handleCommentChange = (comment: string) => {
    if (focusedTooth === null) return;
    const existing = teethData[focusedTooth] ?? {
      toothNumber: focusedTooth,
      status: 'warning' as ToothStatus
    };
    const next = {
      ...teethData,
      [focusedTooth]: {
        ...existing,
        comment: comment.trim().length > 0 ? comment : undefined
      }
    };
    setTeethData(next);
  };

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
      <div className="flex-1 overflow-hidden flex">
        { }
        <div className="flex-1 overflow-y-auto p-4">
          <div className="max-w-lg">
            <Accordion
              value={openSections}
              onValueChange={setOpenSections}
              className="flex flex-col gap-3"
            >
              { }
              <AccordionItem
                value="plan-details"
                className="border rounded-lg overflow-hidden"
              >
                <AccordionTrigger className="px-4 py-3 hover:bg-background-surface/50">
                  <span className="text-sm font-semibold">
                    {t('treatmentPlanLayouts.accordion.planDetails')}
                  </span>
                </AccordionTrigger>
                <AccordionPanel className="px-4 pb-4 pt-2">
                  <div className="flex flex-col gap-4">
                    <FormField
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>
                            {t('treatmentPlanPage.planName')}
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder={t(
                                'treatmentPlanPage.planNamePlaceholder'
                              )}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {t('treatmentPlanPage.description')}
                          </FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder={t(
                                'treatmentPlanPage.descriptionPlaceholder'
                              )}
                              className="min-h-16 resize-none"
                              maxLength={200}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      name="branchId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>{t('treatmentPlanPage.branch')}</FormLabel>
                          <Select
                            value={field.value ?? ''}
                            onValueChange={field.onChange}
                            disabled={tp.isSubmitting}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue
                                  placeholder={t(
                                    'treatmentPlanPage.branchPlaceholder'
                                  )}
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
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </AccordionPanel>
              </AccordionItem>
            </Accordion>

            { }
            <div className="mt-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-text-primary">
                  {t('treatmentPlanPage.visits')}
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={tp.addVisit}
                >
                  <PlusIcon size={14} weight="bold" className="me-1" />
                  {t('treatmentPlanPage.addVisit')}
                </Button>
              </div>
              <div className="flex flex-col gap-2">
                {tp.visits.map((visit, index) => (
                  <VisitCardCompact
                    key={visit.id}
                    index={index}
                    treatmentPlan={tp}
                    isFirst={index === 0}
                    isLast={index === tp.visits.length - 1}
                    isSelected={selectedVisitIndex === index}
                    onClick={() => tp.selectVisit(index)}
                  />
                ))}
              </div>
            </div>

            <VisitsSummaryFooter treatmentPlan={tp} showSaveButton={false} />
          </div>
        </div>

        { }
        <aside className="w-[420px] shrink-0 border-s overflow-y-auto p-4 bg-background-surface/50">
          <Card className="h-full flex flex-col">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                {t('treatmentPlanPage.selectTeethTitle')}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-4">
              { }
              <div className="flex items-center justify-center rounded-xl border border-border-default bg-background-base p-4 min-h-[280px]">
                <TeethSchema
                  teethData={teethData}
                  selectedTooth={focusedTooth}
                  onToothSelect={handleToothSelect}
                  orientation="horizontal"
                />
              </div>

              { }
              <div
                className={cn(
                  'flex items-center gap-3 rounded-lg border border-border-default bg-background-base p-3 transition-opacity',
                  !hasFocus && 'opacity-50 pointer-events-none'
                )}
              >
                <div className="flex items-center justify-center min-w-12 h-8 rounded-md border border-border-default bg-background-surface px-2">
                  <span className="text-xs font-semibold text-text-primary tabular-nums">
                    {hasFocus ? `#${focusedTooth}` : '#--'}
                  </span>
                </div>
                <div className="flex rounded-md border border-border-default overflow-hidden">
                  {STATUS_OPTIONS.map((option, idx) => {
                    const isActive = focusedToothData?.status === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleStatusClick(option.value)}
                        className={cn(
                          'h-8 px-2 text-xs font-medium cursor-pointer transition-colors',
                          idx === 0 && 'border-e border-border-default',
                          isActive
                            ? STATUS_ACTIVE_CLASSES[option.tone]
                            : STATUS_INACTIVE_CLASSES[option.tone]
                        )}
                      >
                        {t(option.labelKey)}
                      </button>
                    );
                  })}
                </div>
                <Input
                  value={focusedToothData?.comment ?? ''}
                  onChange={(e) => handleCommentChange(e.target.value)}
                  placeholder={t('treatmentPlanPage.toothCommentPlaceholder')}
                  maxLength={200}
                  className="flex-1 h-8 text-xs bg-background-surface"
                  disabled={!hasFocus || !focusedToothData?.status}
                />
              </div>

              { }
              <div className="border-t pt-4">
                <p className="text-xs font-semibold text-text-secondary mb-2">
                  {t('treatmentPlanLayouts.teethLegend.title')}
                </p>
                <div className="flex flex-col gap-1.5">
                  {allTeethByVisit.map((visitInfo) => (
                    <button
                      key={visitInfo.index}
                      type="button"
                      onClick={() => tp.selectVisit(visitInfo.index)}
                      className={cn(
                        'w-full flex items-center gap-2 px-2 py-1.5 rounded text-start transition-colors',
                        selectedVisitIndex === visitInfo.index
                          ? 'bg-primary/10'
                          : 'hover:bg-background-surface'
                      )}
                    >
                      <div
                        className={cn(
                          'w-3 h-3 rounded-full shrink-0',
                          visitInfo.color.bg
                        )}
                      />
                      <TruncateText className="text-xs text-text-primary flex-1">
                        {visitInfo.name}
                      </TruncateText>
                      <span className="text-xs text-text-secondary">
                        {visitInfo.teeth.length > 0
                          ? visitInfo.teeth
                            .slice(0, 3)
                            .map((n) => `#${n}`)
                            .join(', ') +
                          (visitInfo.teeth.length > 3
                            ? ` +${visitInfo.teeth.length - 3}`
                            : '')
                          : t('treatmentPlanPage.noTeethSelected')}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
