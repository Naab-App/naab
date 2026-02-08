import { useRef, useState } from 'react';

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarCheckIcon,
  FloppyDiskIcon,
  NoteIcon,
  PlusIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import type { StockItemListResponse } from '@/api/stock';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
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
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';

import { TruncateText } from '@/components/common';

import { CannotDeleteVisitDialog } from './cannot-delete-visit-dialog';
import { SectionHeader } from './section-header';
import { TeethSchemaDialog } from './teeth-schema-dialog';
import { VisitStockDialog } from './visit-stock-dialog';
import { VisitsAccordion } from './visits-accordion';

interface TreatmentPlanFormProps {
  treatmentPlan: UseTreatmentPlanHook;
}

type SectionId = 'details' | 'visits';

export function TreatmentPlanForm(props: TreatmentPlanFormProps) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const tp = props.treatmentPlan;
  const [teethDialogOpen, setTeethDialogOpen] = useState(false);
  const [teethDialogVisitIndex, setTeethDialogVisitIndex] = useState(0);
  const [stockDialogOpen, setStockDialogOpen] = useState(false);
  const [stockDialogVisitIndex, setStockDialogVisitIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<SectionId, HTMLDivElement | null>>({
    details: null,
    visits: null
  });

  const handleOpenTeethDialog = (visitIndex: number) => {
    setTeethDialogVisitIndex(visitIndex);
    setTeethDialogOpen(true);
  };

  const handleOpenStockDialog = (visitIndex: number) => {
    setStockDialogVisitIndex(visitIndex);
    setStockDialogOpen(true);
  };

  const handleSaveStockItems = (items: Array<{ stockItemId: string; name: string; quantity: number; maxQuantity?: number }>) => {
    tp.form.setValue(`visits.${stockDialogVisitIndex}.stockItems`, items, {
      shouldDirty: true,
      shouldValidate: true
    });
  };

  const branchId = tp.form.watch('branchId');
  const currentStockItems = tp.form.watch(`visits.${stockDialogVisitIndex}.stockItems`) ?? [];

  const stockItemsQuery = api.stock.hooks.useGetStockItems(
    { branchId: branchId || undefined, limit: 1 },
    {
      enabled: !!branchId,
      placeholderData: () => {
        const cachedQueries = queryClient.getQueriesData<StockItemListResponse>({
          queryKey: api.stock.keys.lists()
        });
        for (const [queryKey, data] of cachedQueries) {
          const params = queryKey[2] as { branchId?: string } | undefined;
          if (params?.branchId === branchId && data?.data?.length) {
            return {
              data: data.data.slice(0, 1),
              meta: { ...data.meta, total: data.data.length }
            };
          }
        }
        return undefined;
      }
    }
  );
  const hasProducts = (stockItemsQuery.data?.data?.length ?? 0) > 0;

  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const actionLabel = tp.isEditMode
    ? t('common.save')
    : t('treatmentPlanPage.create');

  const BackIcon = i18n.dir() === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  return (
    <div className="flex flex-col h-full bg-background-base">
      <header className="border-b bg-background-base/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="flex items-center gap-2 max-w-5xl mx-auto w-full px-6 py-3">
          <Button
            type="button"
            variant="outline"
            size="equal"
            onClick={tp.goBack}
            className="shrink-0"
          >
            <BackIcon size={20} weight="regular" />
          </Button>
          <div className="flex-1 min-w-0">
            <TruncateText
              as="h1"
              className="text-lg font-medium text-text-primary"
            >
              {pageTitle}
            </TruncateText>
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={tp.isSubmitting}
            disabled={!tp.canModifyTreatmentPlan || !tp.hasChanges}
            className="shrink-0 md:min-w-[140px]"
          >
            <FloppyDiskIcon className="size-5 md:hidden" weight="bold" />
            <span className="hidden md:inline">{actionLabel}</span>
          </Button>
        </div>
      </header>
      <div ref={containerRef} className="flex-1">
        <div className="flex flex-col gap-8 max-w-5xl mx-auto p-6">
          {tp.isReadOnly && (
            <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/8 p-4 text-warning">
              <WarningCircleIcon size={20} weight="fill" className="mt-0.5 shrink-0" />
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">
                  {t('treatmentPlanPage.readOnlyArchivedBranch.title')}
                </p>
                <p className="text-xs text-text-secondary">
                  {t('treatmentPlanPage.readOnlyArchivedBranch.description')}
                </p>
              </div>
            </div>
          )}
          <section
            ref={(el: HTMLDivElement | null) => {
              sectionRefs.current.details = el;
            }}
          >
            <SectionHeader
              icon={NoteIcon}
              title={t('treatmentPlanPage.sections.details')}
              subtitle={t('treatmentPlanPage.sections.detailsSubtitle')}
            />
            <Card className="mt-4 overflow-hidden">
              <CardContent className="flex flex-col gap-5">
                <FormField
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required className="text-sm font-medium">
                        {t('treatmentPlanPage.planName')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          autoFocus
                          placeholder={t(
                            'treatmentPlanPage.planNamePlaceholder'
                          )}
                          className="h-11"
                          disabled={!tp.canModifyTreatmentPlan || tp.isSubmitting}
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
                      <div className="flex items-center justify-between">
                        <FormLabel className="text-sm font-medium">
                          {t('treatmentPlanPage.description')}
                        </FormLabel>
                      </div>
                      <FormControl>
                        <Textarea
                          placeholder={t(
                            'treatmentPlanPage.descriptionPlaceholder'
                          )}
                          className="min-h-24 resize-none"
                          maxLength={2000}
                          disabled={!tp.canModifyTreatmentPlan || tp.isSubmitting}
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
                      <FormLabel required className="text-sm font-medium">
                        {t('treatmentPlanPage.branch')}
                      </FormLabel>
                      <Select
                        value={field.value ?? ''}
                        onValueChange={field.onChange}
                        disabled={!tp.canModifyTreatmentPlan || tp.isSubmitting}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11">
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
              </CardContent>
            </Card>
          </section>
          <section
            id="visits"
            ref={(el: HTMLDivElement | null) => {
              sectionRefs.current.visits = el;
            }}
            className="pb-8 scroll-mt-16"
          >
            <div className="flex items-center justify-between">
              <SectionHeader
                icon={CalendarCheckIcon}
                title={t('treatmentPlanPage.sections.visits')}
                subtitle={t('treatmentPlanPage.sections.visitsSubtitle')}
              />
              <Button
                type="button"
                variant="outline"
                size="equal"
                onClick={tp.addVisit}
                disabled={!tp.canModifyTreatmentPlan}
                className="md:size-auto md:h-11 md:px-4 md:gap-2"
              >
                <PlusIcon size={18} weight="bold" />
                <span className="hidden md:inline">
                  {t('treatmentPlanPage.addVisit')}
                </span>
              </Button>
            </div>
            {tp.visits.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CalendarCheckIcon size={20} weight="duotone" />
                  </EmptyMedia>
                  <EmptyTitle>
                    {t('treatmentPlanPage.emptyVisits.title')}
                  </EmptyTitle>
                  <EmptyDescription>
                    {t('treatmentPlanPage.emptyVisits.description')}
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={tp.addVisit}
                    disabled={!tp.canModifyTreatmentPlan}
                    className="gap-2"
                  >
                    <PlusIcon size={18} weight="bold" />
                    {t('treatmentPlanPage.addVisit')}
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <div className="flex flex-col gap-4 mt-6">
                <VisitsAccordion
                  treatmentPlan={tp}
                  branchId={branchId}
                  hasProducts={hasProducts}
                  onOpenTeethDialog={handleOpenTeethDialog}
                  onOpenStockDialog={handleOpenStockDialog}
                />
                <button
                  type="button"
                  onClick={tp.addVisit}
                  disabled={!tp.canModifyTreatmentPlan}
                  className="w-full h-14 cursor-pointer flex items-center justify-center gap-2.5 rounded-xl border-2 border-dashed border-border-default hover:border-primary/50 hover:bg-primary/4 text-text-secondary hover:text-primary font-medium transition-all duration-200 group"
                >
                  <div className="w-7 h-7 rounded-lg bg-background-surface group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                    <PlusIcon size={16} weight="bold" className="group-hover:text-primary transition-colors" />
                  </div>
                  {t('treatmentPlanPage.addAnotherVisit')}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
      <TeethSchemaDialog
        open={teethDialogOpen}
        onOpenChange={setTeethDialogOpen}
        visitIndex={teethDialogVisitIndex}
        treatmentPlan={tp}
        patientId={tp.patientData.id}
      />
      <VisitStockDialog
        open={stockDialogOpen}
        onOpenChange={setStockDialogOpen}
        branchId={branchId ?? ''}
        items={currentStockItems}
        onSave={handleSaveStockItems}
      />
      {tp.cannotDeleteDialogState.paymentStatus && (
        <CannotDeleteVisitDialog
          open={tp.cannotDeleteDialogState.open}
          onOpenChange={(open) => {
            if (!open) tp.closeCannotDeleteDialog();
          }}
          paymentStatus={tp.cannotDeleteDialogState.paymentStatus}
        />
      )}
      {tp.unsavedChangesDialog}
    </div>
  );
}
