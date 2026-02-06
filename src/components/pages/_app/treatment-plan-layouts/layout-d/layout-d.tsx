import { useState } from 'react';

import {
  ArrowLeftIcon,
  CheckIcon,
  ClipboardTextIcon,
  ListChecksIcon,
  PlusIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { PlanDetailsCard, VisitCardExpanded } from '../shared';
import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel
} from '@/components/ui/form';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';
import { cn } from '@/utils/common';

interface LayoutDProps {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}

type Step = 'plan-info' | 'visits' | 'review';

const STEPS: { id: Step; labelKey: string; icon: typeof ClipboardTextIcon }[] =
  [
    {
      id: 'plan-info',
      labelKey: 'treatmentPlanLayouts.steps.planInfo',
      icon: ClipboardTextIcon
    },
    {
      id: 'visits',
      labelKey: 'treatmentPlanLayouts.steps.visits',
      icon: ListChecksIcon
    },
    {
      id: 'review',
      labelKey: 'treatmentPlanLayouts.steps.review',
      icon: CheckIcon
    }
  ];

export function LayoutD(props: LayoutDProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const patientName =
    `${tp.patientData.firstName} ${tp.patientData.lastName}`.trim();
  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const [currentStep, setCurrentStep] = useState<Step>('plan-info');
  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);

  const goToStep = (step: Step) => {
    setCurrentStep(step);
  };

  const goNext = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < STEPS.length) {
      setCurrentStep(STEPS[nextIndex].id);
    }
  };

  const goBack = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(STEPS[prevIndex].id);
    }
  };

  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === STEPS.length - 1;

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
      </header>

      { }
      <div className="px-6 py-4 border-b bg-background-surface/50">
        <div className="flex items-center justify-center gap-4 max-w-xl mx-auto">
          {STEPS.map((step, index) => {
            const isActive = step.id === currentStep;
            const isCompleted = index < currentStepIndex;
            const Icon = step.icon;

            return (
              <div key={step.id} className="flex items-center">
                {index > 0 && (
                  <div
                    className={cn(
                      'h-px w-12 mx-2',
                      isCompleted ? 'bg-primary' : 'bg-border-default'
                    )}
                  />
                )}
                <button
                  type="button"
                  onClick={() => goToStep(step.id)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-full transition-colors',
                    isActive && 'bg-primary text-primary-foreground',
                    isCompleted && !isActive && 'bg-primary/10 text-primary',
                    !isActive &&
                    !isCompleted &&
                    'bg-background-base text-text-secondary'
                  )}
                >
                  <div
                    className={cn(
                      'w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium',
                      isActive && 'bg-primary-foreground/20',
                      isCompleted && !isActive && 'bg-primary/20'
                    )}
                  >
                    {isCompleted ? (
                      <CheckIcon size={14} weight="bold" />
                    ) : (
                      <Icon size={14} weight="bold" />
                    )}
                  </div>
                  <span className="text-sm font-medium">
                    {t(step.labelKey, { defaultValue: step.id })}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      { }
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-xl mx-auto">
          {currentStep === 'plan-info' && <StepPlanInfo treatmentPlan={tp} />}
          {currentStep === 'visits' && <StepVisits treatmentPlan={tp} />}
          {currentStep === 'review' && <StepReview treatmentPlan={tp} />}
        </div>
      </div>

      { }
      <footer className="px-6 py-4 border-t bg-background-base shrink-0">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={isFirstStep ? tp.goBack : goBack}
          >
            {t('common.back')}
          </Button>
          {isLastStep ? (
            <Button type="submit" disabled={tp.isSubmitting}>
              {tp.isSubmitting
                ? t('common.loading')
                : tp.isEditMode
                  ? t('common.save')
                  : t('treatmentPlanPage.create')}
            </Button>
          ) : (
            <Button type="button" onClick={goNext}>
              {t('common.next')}
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}

function StepPlanInfo(props: {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}) {
  return <PlanDetailsCard treatmentPlan={props.treatmentPlan} />;
}

function StepVisits(props: { treatmentPlan: UseTreatmentPlanLayoutsDemoHook }) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-text-primary">
          {t('treatmentPlanPage.visits')}
        </h2>
        <Button type="button" variant="outline" size="sm" onClick={tp.addVisit}>
          <PlusIcon size={16} weight="bold" className="me-1.5" />
          {t('treatmentPlanPage.addVisit')}
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        {tp.visits.map((visit, index) => (
          <VisitCardExpanded
            key={visit.id}
            index={index}
            treatmentPlan={tp}
            isFirst={index === 0}
            isLast={index === tp.visits.length - 1}
            isExpanded={tp.expandedVisitIndex === index}
            onToggleExpand={() => tp.toggleVisitExpanded(index)}
          />
        ))}
      </div>
    </div>
  );
}

function StepReview(props: { treatmentPlan: UseTreatmentPlanLayoutsDemoHook }) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;

  const planName = tp.form.watch('name');
  const planDescription = tp.form.watch('description');
  const branchId = tp.form.watch('branchId');
  const branch = tp.branches.find((b) => b.id === branchId);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="flex flex-col gap-3 pt-6">
          <h3 className="text-sm font-semibold text-text-primary">
            {t('treatmentPlanLayouts.review.planDetails')}
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-text-secondary">
                {t('treatmentPlanPage.planName')}
              </p>
              <p className="font-medium text-text-primary">{planName || '-'}</p>
            </div>
            <div>
              <p className="text-text-secondary">
                {t('treatmentPlanPage.branch')}
              </p>
              <p className="font-medium text-text-primary">
                {branch?.name || '-'}
              </p>
            </div>
            {planDescription && (
              <div className="col-span-2">
                <p className="text-text-secondary">
                  {t('treatmentPlanPage.description')}
                </p>
                <p className="font-medium text-text-primary">
                  {planDescription}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-6">
          <h3 className="text-sm font-semibold text-text-primary">
            {t('treatmentPlanLayouts.review.visitsOverview')}
          </h3>
          <div className="flex flex-col gap-2">
            {tp.visits.map((visit, index) => {
              const visitName = tp.form.watch(`visits.${index}.name`);
              const visitPrice = tp.form.watch(`visits.${index}.price`);
              const scheduledDateTime = tp.form.watch(
                `visits.${index}.scheduledDateTime`
              );
              const teethData =
                tp.form.watch(`visits.${index}.teethData`) ?? {};
              const teethCount = Object.keys(teethData).length;

              return (
                <div
                  key={visit.id}
                  className="flex items-center justify-between p-3 bg-background-surface rounded-lg"
                >
                  <div>
                    <p className="text-sm font-medium text-text-primary">
                      {index + 1}.{' '}
                      {visitName ||
                        t('treatmentPlanPage.visitNumber', {
                          number: index + 1
                        })}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {scheduledDateTime
                        ? scheduledDateTime.toLocaleDateString(
                          i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                          {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit'
                          }
                        )
                        : t('treatmentPlanPage.notScheduled')}
                      {teethCount > 0 &&
                        ` • ${t('treatmentPlanPage.teeth', { count: teethCount })}`}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-text-primary">
                    ₪{(visitPrice ?? 0).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-secondary">
                {t('treatmentPlanPage.totalCost')}
              </p>
              <p className="text-2xl font-bold text-text-primary">
                ₪{tp.totalCost.toLocaleString()}
              </p>
            </div>
            {tp.showCreateInvoice && (
              <FormField
                name="createInvoice"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-3">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="mt-0! cursor-pointer text-sm">
                      {t('treatmentPlanPage.createInvoice')}
                    </FormLabel>
                  </FormItem>
                )}
              />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
