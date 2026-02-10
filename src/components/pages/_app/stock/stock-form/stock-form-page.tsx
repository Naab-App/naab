import { FloppyDiskIcon, PackageIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import { CreatableCombobox } from '@/components/common/creatable-combobox';
import { Form } from '@/components/common/form-wrapper';
import { ProductImageUpload } from '@/components/common/product-image-upload';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  FormControl,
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

import { SectionHeader } from './section-header';

export function StockFormPage(props: StockFormPageProps) {
  const { t } = useTranslation();
  const stockFormPage = useStockFormPage(props);
  const imageUrl = stockFormPage.form.state.values.imageUrl as string | null;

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
            variant="primary"
            size="lg"
            loading={stockFormPage.isLoading}
            disabled={!stockFormPage.hasChanges}
            onClick={() => stockFormPage.form.handleSubmit()}
            className="shrink-0 md:min-w-32"
          >
            <FloppyDiskIcon className="size-5 md:hidden" weight="bold" />
            <span className="hidden md:inline">{t('common.save')}</span>
          </Button>
        </div>
      </header>
      <div className="flex-1 overflow-auto">
        <Form form={stockFormPage.form}>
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
                        <stockFormPage.form.Field name="name">
                          {(field) => (
                            <FormItem errors={field.state.meta.errors}>
                              <FormLabel
                                required
                                className="text-sm font-medium"
                              >
                                {t('stock.form.name')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  autoFocus
                                  placeholder={t('stock.form.namePlaceholder')}
                                  className="h-11"
                                  value={field.state.value as string}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  onBlur={field.handleBlur}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        </stockFormPage.form.Field>
                        <stockFormPage.form.Field name="category">
                          {(field) => (
                            <FormItem errors={field.state.meta.errors}>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.category')}
                              </FormLabel>
                              <FormControl>
                                <CreatableCombobox
                                  options={stockFormPage.categories}
                                  value={field.state.value as string}
                                  onChange={(val) => {
                                    field.handleChange(val);
                                  }}
                                  placeholder={t(
                                    'stock.form.categoryPlaceholder'
                                  )}
                                  className="h-11"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        </stockFormPage.form.Field>
                      </div>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <stockFormPage.form.Field name="sku">
                          {(field) => (
                            <FormItem errors={field.state.meta.errors}>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.sku')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder={t('stock.form.skuPlaceholder')}
                                  className="h-11"
                                  value={field.state.value as string}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  onBlur={field.handleBlur}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        </stockFormPage.form.Field>
                        <stockFormPage.form.Field name="vendor">
                          {(field) => (
                            <FormItem errors={field.state.meta.errors}>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.vendor')}
                              </FormLabel>
                              <FormControl>
                                <CreatableCombobox
                                  options={stockFormPage.vendors}
                                  value={field.state.value as string}
                                  onChange={(val) => {
                                    field.handleChange(val);
                                  }}
                                  placeholder={t(
                                    'stock.form.vendorPlaceholder'
                                  )}
                                  className="h-11"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        </stockFormPage.form.Field>
                      </div>
                      <stockFormPage.form.Field name="description">
                        {(field) => (
                          <FormItem errors={field.state.meta.errors}>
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
                                value={field.state.value as string}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                onBlur={field.handleBlur}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      </stockFormPage.form.Field>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <stockFormPage.form.Field name="assetValue">
                          {(field) => (
                            <FormItem errors={field.state.meta.errors}>
                              <FormLabel
                                required
                                className="text-sm font-medium"
                              >
                                {t('stock.form.price')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="0"
                                  className="h-11"
                                  value={
                                    (field.state.value as number | null) ?? ''
                                  }
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.handleChange(
                                      value === '' ? null : parseFloat(value)
                                    );
                                  }}
                                  onBlur={field.handleBlur}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        </stockFormPage.form.Field>
                        <stockFormPage.form.Field name="lowStockThreshold">
                          {(field) => (
                            <FormItem errors={field.state.meta.errors}>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.lowStockThreshold')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="5"
                                  className="h-11"
                                  value={
                                    (field.state.value as number | null) ?? ''
                                  }
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.handleChange(
                                      value === '' ? null : parseInt(value, 10)
                                    );
                                  }}
                                  onBlur={field.handleBlur}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        </stockFormPage.form.Field>
                      </div>
                    </CardContent>
                  </Card>
                </section>
              </div>
              <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
                <ProductImageUpload
                  imageUrl={imageUrl}
                  onUpload={stockFormPage.imageUpload.handleUpload}
                  onDelete={
                    imageUrl
                      ? stockFormPage.imageUpload.handleDelete
                      : undefined
                  }
                  isUploading={stockFormPage.imageUpload.isUploading}
                />
                {stockFormPage.branches.length > 0 && (
                  <Card>
                    <CardContent className="flex flex-col gap-3">
                      <h3 className="text-sm font-medium text-text-primary">
                        {t('stock.form.branchStockSimple')}
                      </h3>
                      <div className="flex flex-col gap-3">
                        {stockFormPage.branches.map((branch, index) => (
                          <div key={branch.id} className="flex flex-col gap-2">
                            <span className="text-sm font-medium text-text-secondary">
                              {branch.name}
                            </span>
                            <stockFormPage.form.Field
                              name={`branchStocks[${index}].quantity`}
                            >
                              {(field) => (
                                <Input
                                  type="number"
                                  placeholder={t('stock.form.quantity')}
                                  className="h-9"
                                  value={
                                    (field.state.value as number | null) ?? ''
                                  }
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.handleChange(
                                      value === '' ? null : parseInt(value, 10)
                                    );
                                  }}
                                  onBlur={field.handleBlur}
                                />
                              )}
                            </stockFormPage.form.Field>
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
