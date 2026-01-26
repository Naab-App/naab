import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel
} from '@/components/ui/form';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';

interface VisitsSummaryFooterProps {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
  showSaveButton?: boolean;
  isSticky?: boolean;
}

export function VisitsSummaryFooter(props: VisitsSummaryFooterProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const showSaveButton = props.showSaveButton ?? true;
  const isSticky = props.isSticky ?? false;

  return (
    <div
      className={
        isSticky
          ? 'sticky bottom-0 bg-background-base border-t px-6 py-4'
          : 'border-t px-6 py-4 bg-background-surface rounded-b-lg'
      }
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div>
            <p className="text-xs text-text-secondary">
              {t('treatmentPlanPage.visitCount', { count: tp.visits.length })}
            </p>
            <p className="text-lg font-semibold text-text-primary">
              ₪{tp.totalCost.toLocaleString()}
            </p>
          </div>
          {tp.showCreateInvoice && (
            <FormField
              name="createInvoice"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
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
        {showSaveButton && (
          <Button type="submit" disabled={tp.isSubmitting}>
            {tp.isSubmitting
              ? t('common.loading')
              : tp.isEditMode
                ? t('common.save')
                : t('treatmentPlanPage.create')}
          </Button>
        )}
      </div>
    </div>
  );
}
