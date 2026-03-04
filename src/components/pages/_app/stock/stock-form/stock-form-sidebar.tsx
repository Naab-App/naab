import type {
  StockFormInputSchema,
  StockFormSchema
} from '@/schemas/pages/_app/stock/stock-form';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ProductImageUpload } from '@/components/common/product-image-upload/product-image-upload';
import { TruncateText } from '@/components/common/truncate-text';
import { Card, CardContent } from '@/components/ui/card';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { useStockFormImage } from '@/hooks/pages/_app/stock/stock-form';

interface StockFormSidebarProps {
  form: UseFormReturn<StockFormInputSchema, unknown, StockFormSchema>;
  imageUpload: ReturnType<typeof useStockFormImage>;
  branches: { id: string; name: string }[];
}

export function StockFormSidebar(props: StockFormSidebarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
      <ProductImageUpload
        imageUrl={props.form.watch('imageUrl')}
        onUpload={props.imageUpload.handleUpload}
        onDelete={
          props.form.watch('imageUrl')
            ? props.imageUpload.handleDelete
            : undefined
        }
        isUploading={props.imageUpload.isUploading}
      />
      {props.branches.length > 0 && (
        <Card className="min-w-0 overflow-hidden">
          <CardContent className="flex min-w-0 flex-col gap-3">
            <h3 className="text-sm font-medium text-text-primary">
              {t('stock.form.branchStockSimple')}
            </h3>
            <div className="flex min-w-0 flex-col gap-3">
              {props.branches.map((branch, index) => (
                <div
                  key={branch.id}
                  className="flex min-w-0 flex-col gap-2 overflow-hidden"
                >
                  <TruncateText
                    as="span"
                    className="max-w-full text-sm font-medium text-text-secondary"
                  >
                    {branch.name}
                  </TruncateText>
                  <FormField
                    control={props.form.control}
                    name={`branchStocks.${index}.quantity`}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            type="number"
                            size="md"
                            placeholder={t('stock.form.quantityPlaceholder')}
                            value={field.value ?? ''}
                            onChange={(e) => {
                              const value = e.target.value;
                              field.onChange(
                                value === '' ? null : parseInt(value)
                              );
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
