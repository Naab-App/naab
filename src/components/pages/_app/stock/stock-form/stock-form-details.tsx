import type {
  StockFormInputSchema,
  StockFormSchema
} from '@/schemas/pages/_app/stock/stock-form';
import { PackageIcon } from '@phosphor-icons/react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { SectionHeader } from '@/components/pages/_app/stock/stock-form/section-header';
import { Card, CardContent } from '@/components/ui/card';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface StockFormDetailsProps {
  form: UseFormReturn<StockFormInputSchema, unknown, StockFormSchema>;
}

export function StockFormDetails(props: StockFormDetailsProps) {
  const { t } = useTranslation();

  return (
    <section>
      <SectionHeader
        icon={PackageIcon}
        title={t('stock.form.productDetails')}
        subtitle={t('stock.form.productDetailsSubtitle')}
      />
      <Card className="mt-4 overflow-hidden">
        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              control={props.form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required className="text-sm font-medium">
                    {t('stock.form.name')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      autoFocus
                      size="xl"
                      placeholder={t('stock.form.namePlaceholder')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={props.form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">
                    {t('stock.form.category')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      size="xl"
                      placeholder={t('stock.form.categoryPlaceholder')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              control={props.form.control}
              name="sku"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">
                    {t('stock.form.sku')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      size="xl"
                      placeholder={t('stock.form.skuPlaceholder')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={props.form.control}
              name="vendor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">
                    {t('stock.form.vendor')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      size="xl"
                      placeholder={t('stock.form.vendorPlaceholder')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={props.form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium">
                  {t('stock.form.description')}
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t('stock.form.descriptionPlaceholder')}
                    className="min-h-24 resize-none"
                    maxLength={2000}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              control={props.form.control}
              name="assetValue"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required className="text-sm font-medium">
                    {t('stock.form.price')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      size="xl"
                      placeholder={t('stock.form.pricePlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(value === '' ? null : parseFloat(value));
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={props.form.control}
              name="lowStockThreshold"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required className="text-sm font-medium">
                    {t('stock.form.lowStockThreshold')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      size="xl"
                      placeholder={t('stock.form.lowStockThresholdPlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(value === '' ? null : parseInt(value));
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
