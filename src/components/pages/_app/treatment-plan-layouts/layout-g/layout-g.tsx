import { useState } from 'react';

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
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';

interface LayoutGProps {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}

type TabValue = 'plan-info' | 'visits' | 'summary';

export function LayoutG(props: LayoutGProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const patientName =
    `${tp.patientData.firstName} ${tp.patientData.lastName}`.trim();
  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const [activeTab, setActiveTab] = useState<TabValue>('plan-info');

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
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as TabValue)}
        className="flex-1 flex flex-col min-h-0"
      >
        <div className="border-b bg-background-surface/50 px-6">
          <TabsList variant="underline" className="gap-6">
            <TabsTab value="plan-info" className="text-sm">
              {t('treatmentPlanLayouts.tabs.planInfo')}
            </TabsTab>
            <TabsTab value="visits" className="text-sm">
              {t('treatmentPlanLayouts.tabs.visits')}
              {tp.visits.length > 0 && (
                <span className="ms-1.5 px-1.5 py-0.5 text-xs bg-primary/10 text-primary rounded-full">
                  {tp.visits.length}
                </span>
              )}
            </TabsTab>
            <TabsTab value="summary" className="text-sm">
              {t('treatmentPlanLayouts.tabs.summary')}
            </TabsTab>
          </TabsList>
        </div>

        <div className="flex-1 overflow-y-auto">
          <TabsPanel value="plan-info" className="p-6">
            <TabPlanInfo treatmentPlan={tp} />
          </TabsPanel>
          <TabsPanel value="visits" className="p-6">
            <TabVisits treatmentPlan={tp} />
          </TabsPanel>
          <TabsPanel value="summary" className="p-6">
            <TabSummary treatmentPlan={tp} />
          </TabsPanel>
        </div>
      </Tabs>
    </div>
  );
}

function TabPlanInfo(props: {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}) {
  return (
    <div className="max-w-xl mx-auto">
      <PlanDetailsCard treatmentPlan={props.treatmentPlan} />
    </div>
  );
}

function TabVisits(props: { treatmentPlan: UseTreatmentPlanLayoutsDemoHook }) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-text-primary">
          {t('treatmentPlanPage.visits')}
        </h2>
        <Button type="button" variant="outline" size="sm" onClick={tp.addVisit}>
          <PlusIcon size={16} weight="bold" className="me-1.5" />
          {t('treatmentPlanPage.addVisit')}
        </Button>
      </div>
      {tp.visits.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-text-secondary mb-4">
              {t('treatmentPlanPage.noVisitsYet')}
            </p>
            <Button type="button" variant="outline" onClick={tp.addVisit}>
              <PlusIcon size={16} weight="bold" className="me-1.5" />
              {t('treatmentPlanPage.addVisit')}
            </Button>
          </CardContent>
        </Card>
      ) : (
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
      )}
    </div>
  );
}

function TabSummary(props: { treatmentPlan: UseTreatmentPlanLayoutsDemoHook }) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;

  const planName = tp.form.watch('name');
  const planDescription = tp.form.watch('description');
  const branchId = tp.form.watch('branchId');
  const branch = tp.branches.find((b) => b.id === branchId);

  return (
    <div className="flex flex-col gap-4 max-w-xl mx-auto">
      { }
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-sm font-semibold text-text-primary mb-4">
            {t('treatmentPlanLayouts.review.planDetails')}
          </h3>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-secondary">
                {t('treatmentPlanPage.planName')}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {planName || '-'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-secondary">
                {t('treatmentPlanPage.branch')}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {branch?.name || '-'}
              </span>
            </div>
            {planDescription && (
              <div>
                <span className="text-sm text-text-secondary">
                  {t('treatmentPlanPage.description')}
                </span>
                <p className="text-sm text-text-primary mt-1">
                  {planDescription}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      { }
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-sm font-semibold text-text-primary mb-4">
            {t('treatmentPlanLayouts.review.visitsOverview')} (
            {tp.visits.length})
          </h3>
          {tp.visits.length === 0 ? (
            <p className="text-sm text-text-secondary text-center py-4">
              {t('treatmentPlanPage.noVisitsYet')}
            </p>
          ) : (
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
                    <div className="flex-1 min-w-0">
                      <TruncateText
                        as="p"
                        className="text-sm font-medium text-text-primary"
                      >
                        {index + 1}.{' '}
                        {visitName ||
                          t('treatmentPlanPage.visitNumber', {
                            number: index + 1
                          })}
                      </TruncateText>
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
                    <span className="text-sm font-semibold text-text-primary shrink-0">
                      ₪{(visitPrice ?? 0).toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      { }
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
