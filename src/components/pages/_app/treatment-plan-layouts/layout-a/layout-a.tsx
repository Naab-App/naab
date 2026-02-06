import { ArrowLeftIcon, PlusIcon } from '@phosphor-icons/react';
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
import { Separator } from '@/components/ui/separator';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';

interface LayoutAProps {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}

export function LayoutA(props: LayoutAProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const patientName =
    `${tp.patientData.firstName} ${tp.patientData.lastName}`.trim();
  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  return (
    <div className="flex flex-col h-full">
      { }
      <header className="flex items-center gap-2 md:gap-4 px-4 md:px-6 py-3 md:py-4 border-b bg-background-base shrink-0">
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
      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
        { }
        <aside className="w-full md:w-80 shrink-0 border-b md:border-b-0 md:border-e overflow-y-auto p-4 bg-background-surface/50">
          <div className="flex flex-col gap-4">
            <PlanDetailsCard treatmentPlan={tp} />
            <Separator />
            <Card>
              <CardContent className="pt-4">
                <div className="flex flex-col gap-3">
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
                  <Separator />
                  <div>
                    <p className="text-xs text-text-secondary">
                      {t('treatmentPlanPage.totalCost')}
                    </p>
                    <p className="text-2xl font-bold text-text-primary">
                      ₪{tp.totalCost.toLocaleString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </aside>

        { }
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="max-w-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-text-primary">
                {t('treatmentPlanPage.visits')}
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
        </main>
      </div>
    </div>
  );
}
