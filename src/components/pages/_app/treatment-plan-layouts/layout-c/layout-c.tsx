import { ArrowLeftIcon, PlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { VisitCardCompact, VisitCardExpanded } from '../shared';
import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';

interface LayoutCProps {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}

export function LayoutC(props: LayoutCProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const patientName =
    `${tp.patientData.firstName} ${tp.patientData.lastName}`.trim();
  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const selectedVisitIndex = tp.selectedVisitIndex;
  const hasVisits = tp.visits.length > 0;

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
        <aside className="w-72 shrink-0 border-e flex flex-col bg-background-surface/50">
          <div className="p-4 border-b">
            <FormField
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">
                    {t('treatmentPlanPage.planName')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('treatmentPlanPage.planNamePlaceholder')}
                      className="h-9 text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
                {t('treatmentPlanPage.visits')}
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={tp.addVisit}
                className="h-6 px-2"
              >
                <PlusIcon size={12} weight="bold" />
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

          <div className="p-3 border-t bg-background-base">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-secondary">
                {t('treatmentPlanPage.totalCost')}
              </span>
              <span className="font-semibold text-text-primary">
                ₪{tp.totalCost.toLocaleString()}
              </span>
            </div>
          </div>
        </aside>

        { }
        <main className="flex-1 overflow-y-auto p-6">
          {hasVisits ? (
            <div className="max-w-xl">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {t('treatmentPlanPage.visitNumber', {
                      number: selectedVisitIndex + 1
                    })}
                  </CardTitle>
                </CardHeader>
                <VisitCardExpanded
                  index={selectedVisitIndex}
                  treatmentPlan={tp}
                  isFirst={selectedVisitIndex === 0}
                  isLast={selectedVisitIndex === tp.visits.length - 1}
                  showHeader={false}
                />
              </Card>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <p className="text-text-secondary mb-4">
                  {t('treatmentPlanPage.noVisitsYet')}
                </p>
                <Button type="button" variant="outline" onClick={tp.addVisit}>
                  <PlusIcon size={16} weight="bold" className="me-1.5" />
                  {t('treatmentPlanPage.addVisit')}
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
