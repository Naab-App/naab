import { FloppyDiskIcon, PackageIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { ProductImageUpload } from '@/components/common/product-image-upload/product-image-upload';
import { TruncateText } from '@/components/common/truncate-text';
import { SectionHeader } from '@/components/pages/_app/stock/stock-form/section-header';
import { Button } from '@/components/ui/button';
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
import {
  type StockFormPageProps,
  useStockFormPage
} from '@/hooks/pages/_app/stock/stock-form';

const STOCK_FORM_ID = 'stock-form';

export function StockFormPage(props: StockFormPageProps) {
  const { t } = useTranslation();
  const stockFormPage = useStockFormPage(props);

  return (
    <div className="flex h-full flex-col bg-background-base">
      <header className="sticky top-0 z-20 border-b bg-background-base/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-6 py-3">
          <Button
            type="button"
            variant="outline"
            size="equal"
            onClick={stockFormPage.handleNavigateBack}
            className="shrink-0"
          >
            <stockFormPage.BackIcon size={20} weight="regular" />
          </Button>
          <div className="min-w-0 flex-1">
            <TruncateText
              as="h1"
              className="text-lg font-semibold text-text-primary"
            >
              {stockFormPage.pageTitle}
            </TruncateText>
          </div>
          <Button
            type="submit"
            form={STOCK_FORM_ID}
            variant="primary"
            size="lg"
            loading={stockFormPage.isLoading}
            disabled={!stockFormPage.hasChanges}
            onClick={stockFormPage.handleSubmit}
            className="shrink-0 md:min-w-32"
          >
            <FloppyDiskIcon className="size-5 md:hidden" weight="bold" />
            <span className="hidden md:inline">{t('common.save')}</span>
          </Button>
        </div>
      </header>
      <div className="flex-1 overflow-auto">
        <Form
          id={STOCK_FORM_ID}
          form={stockFormPage.form}
          onSubmit={stockFormPage.handleSubmit}
        >
          <div className="mx-auto max-w-6xl p-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
              <div className="flex flex-col gap-6">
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
                          control={stockFormPage.form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel
                                required
                                className="text-sm font-medium"
                              >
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
                          control={stockFormPage.form.control}
                          name="category"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.category')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  size="xl"
                                  placeholder={t(
                                    'stock.form.categoryPlaceholder'
                                  )}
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
                          control={stockFormPage.form.control}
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
                          control={stockFormPage.form.control}
                          name="vendor"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.vendor')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  size="xl"
                                  placeholder={t(
                                    'stock.form.vendorPlaceholder'
                                  )}
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={stockFormPage.form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">
                              {t('stock.form.description')}
                            </FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder={t(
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
                          control={stockFormPage.form.control}
                          name="assetValue"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel
                                required
                                className="text-sm font-medium"
                              >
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
                                    field.onChange(
                                      value === '' ? null : parseFloat(value)
                                    );
                                  }}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={stockFormPage.form.control}
                          name="lowStockThreshold"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.lowStockThreshold')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  size="xl"
                                  placeholder={t(
                                    'stock.form.lowStockThresholdPlaceholder'
                                  )}
                                  {...field}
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
                    </CardContent>
                  </Card>
                </section>
              </div>
              <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
                <ProductImageUpload
                  imageUrl={stockFormPage.form.watch('imageUrl')}
                  onUpload={stockFormPage.imageUpload.handleUpload}
                  onDelete={
                    stockFormPage.form.watch('imageUrl')
                      ? stockFormPage.imageUpload.handleDelete
                      : undefined
                  }
                  isUploading={stockFormPage.imageUpload.isUploading}
                />
                {stockFormPage.branches.length > 0 && (
                  <Card className="min-w-0 overflow-hidden">
                    <CardContent className="flex min-w-0 flex-col gap-3">
                      <h3 className="text-sm font-medium text-text-primary">
                        {t('stock.form.branchStockSimple')}
                      </h3>
                      <div className="flex min-w-0 flex-col gap-3">
                        {stockFormPage.branches.map((branch, index) => (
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
                              control={stockFormPage.form.control}
                              name={`branchStocks.${index}.quantity`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      size="md"
                                      placeholder={t(
                                        'stock.form.quantityPlaceholder'
                                      )}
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
            </div>
          </div>
        </Form>
      </div>
    </div>
  );
}
