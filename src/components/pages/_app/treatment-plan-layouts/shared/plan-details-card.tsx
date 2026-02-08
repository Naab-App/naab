import { useTranslation } from 'react-i18next';

import { Card, CardContent } from '@/components/ui/card';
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

interface PlanDetailsCardProps {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
  showCard?: boolean;
}

export function PlanDetailsCard(props: PlanDetailsCardProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const description = tp.form.watch('description') ?? '';
  const charCount = description?.length ?? 0;

  const content = (
    <div className="flex flex-col gap-4">
      <FormField
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel required>{t('treatmentPlanPage.planName')}</FormLabel>
            <FormControl>
              <Input
                autoFocus
                placeholder={t('treatmentPlanPage.planNamePlaceholder')}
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
              <FormLabel>{t('treatmentPlanPage.description')}</FormLabel>
              <span className="text-xs text-text-tertiary">
                {charCount}/200
              </span>
            </div>
            <FormControl>
              <Textarea
                placeholder={t('treatmentPlanPage.descriptionPlaceholder')}
                className="min-h-20 resize-none"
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
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  if (props.showCard === false) {
    return content;
  }

  return (
    <Card>
      <CardContent className="pt-6">{content}</CardContent>
    </Card>
  );
}
