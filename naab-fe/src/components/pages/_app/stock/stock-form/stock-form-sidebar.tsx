import type {
  StockFormInputSchema,
  StockFormSchema
} from '@/schemas/pages/_app/stock/stock-form';
import type { UseFormReturn } from 'react-hook-form';
import { ProductImageUpload } from '@/components/common/product-image-upload';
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
import { useStockFormSidebar } from '@/hooks/pages/_app/stock/stock-form-sidebar';

interface StockFormSidebarProps {
  form: UseFormReturn<StockFormInputSchema, unknown, StockFormSchema>;
  imageUpload: ReturnType<typeof useStockFormImage>;
  branches: { id: string; name: string }[];
}

export function StockFormSidebar(props: StockFormSidebarProps) {
  const stockFormSidebar = useStockFormSidebar(props);

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
      <ProductImageUpload
        imageUrl={stockFormSidebar.imageUrl}
        onUpload={stockFormSidebar.imageUpload.handleUpload}
        onDelete={
          stockFormSidebar.hasImage
            ? stockFormSidebar.imageUpload.handleDelete
            : undefined
        }
        isUploading={stockFormSidebar.imageUpload.isUploading}
      />
      {stockFormSidebar.showBranchStock && (
        <Card className="min-w-0 overflow-hidden">
          <CardContent className="flex min-w-0 flex-col gap-3">
            <h3 className="text-sm font-medium text-text-primary">
              {stockFormSidebar.t('stock.form.branchStockSimple')}
            </h3>
            <div className="flex min-w-0 flex-col gap-3">
              {stockFormSidebar.branches.map((branch, index) => (
                <div
                  key={branch.id}
                  className="flex min-w-0 flex-col gap-2 overflow-hidden"
                >
                  <TruncateText
                    as="span"
                    className="text-sm font-medium text-text-secondary"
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
                            placeholder={stockFormSidebar.t(
                              'stock.form.quantityPlaceholder'
                            )}
                            value={field.value ?? ''}
                            onChange={(event) => {
                              field.onChange(
                                stockFormSidebar.parseNullableIntInput(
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
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
