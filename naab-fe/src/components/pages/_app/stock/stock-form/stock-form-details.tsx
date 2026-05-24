import type {
  StockFormInputSchema,
  StockFormSchema
} from '@/schemas/pages/_app/stock/stock-form';
import { PackageIcon } from '@phosphor-icons/react';
import type { UseFormReturn } from 'react-hook-form';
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
import { useStockFormDetails } from '@/hooks/pages/_app/stock/stock-form-details';

interface StockFormDetailsProps {
  form: UseFormReturn<StockFormInputSchema, unknown, StockFormSchema>;
}

export function StockFormDetails(props: StockFormDetailsProps) {
  const stockFormDetails = useStockFormDetails();

  return (
    <section>
      <SectionHeader
        icon={PackageIcon}
        title={stockFormDetails.t('stock.form.productDetails')}
        subtitle={stockFormDetails.t('stock.form.productDetailsSubtitle')}
      />
      <Card className="mt-4 overflow-hidden">
        <CardContent className="flex flex-col gap-5">
          <FormField
            control={props.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel required className="text-sm font-medium">
                  {stockFormDetails.t('stock.form.name')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus
                    size="xl"
                    placeholder={stockFormDetails.t('stock.form.namePlaceholder')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={props.form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium">
                  {stockFormDetails.t('stock.form.description')}
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={stockFormDetails.t(
                      'stock.form.descriptionPlaceholder'
                    )}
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
                    {stockFormDetails.t('stock.form.price')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      size="xl"
                      placeholder={stockFormDetails.t('stock.form.pricePlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                      onChange={(event) => {
                        field.onChange(
                          stockFormDetails.parseNullableFloatInput(
                            event.target.value
                          )
                        );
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
                    {stockFormDetails.t('stock.form.lowStockThreshold')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      size="xl"
                      placeholder={stockFormDetails.t(
                        'stock.form.lowStockThresholdPlaceholder'
                      )}
                      {...field}
                      value={field.value ?? ''}
                      onChange={(event) => {
                        field.onChange(
                          stockFormDetails.parseNullableIntInput(
                            event.target.value
                          )
                        );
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
