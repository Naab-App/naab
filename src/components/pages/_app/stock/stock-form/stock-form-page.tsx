import {
  ArrowLeftIcon,
  ArrowRightIcon,
  FloppyDiskIcon,
  PackageIcon
} from '@phosphor-icons/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { StockItemResponse } from '@/api/stock';
import { Form } from '@/components/common/form-wrapper';
import { ProductImageUpload } from '@/components/common/product-image-upload';
import { TruncateText } from '@/components/common';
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
import { useStockFormImage } from '@/hooks/pages/_app/stock/stock-form';
import {
  createStockFormSchema,
  type StockFormSchema
} from '@/schemas/pages/_app/stock/stock-form';

import { SectionHeader } from './section-header';

interface StockFormPageProps {
  stockItem?: StockItemResponse;
  mode: 'create' | 'edit';
}

export function StockFormPage(props: StockFormPageProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const { data: categoriesData } = api.stock.hooks.useGetStockCategories();
  const { data: vendorsData } = api.stock.hooks.useGetStockVendors();
  const { data: branchesData } = api.branches.hooks.useGetBranches();

  const categories: string[] =
    (categoriesData as { data: string[] } | undefined)?.data ?? [];
  const vendors: string[] =
    (vendorsData as { data: string[] } | undefined)?.data ?? [];
  const branches = branchesData?.data ?? [];

  const createMutation = api.stock.hooks.useCreateStockItem({
    onSuccess: () => {
      toast.success(t('stock.form.createSuccess'));
      navigate({ to: '/stock' });
    },
    onError: () => {
      toast.error(t('stock.form.createError'));
    }
  });

  const updateMutation = api.stock.hooks.useUpdateStockItem({
    onError: () => {
      toast.error(t('stock.form.updateError'));
    }
  });

  const addBranchStockMutation = api.stock.hooks.useAddBranchStock({
    onError: () => {
      toast.error(t('stock.form.updateError'));
    }
  });

  const updateBranchStockMutation = api.stock.hooks.useUpdateBranchStock({
    onError: () => {
      toast.error(t('stock.form.updateError'));
    }
  });

  const existingBranchStocks = props.stockItem?.branchStocks ?? [];

  const getDefaultBranchStocks = (): StockFormSchema['branchStocks'] => {
    return branches.map((branch) => {
      const existing = existingBranchStocks.find(
        (bs) => bs.branchId === branch.id
      );
      return {
        branchId: branch.id,
        quantity: existing?.quantity ?? null
      };
    });
  };

  const formSchema = useMemo(() => createStockFormSchema(t), [t]);

  const form = useForm<StockFormSchema>({
    defaultValues: {
      name: props.stockItem?.name ?? '',
      category: props.stockItem?.category ?? '',
      imageUrl: props.stockItem?.imageUrl ?? '',
      sku: props.stockItem?.sku ?? '',
      vendor: props.stockItem?.vendor ?? '',
      description: props.stockItem?.description ?? '',
      assetValue: props.stockItem?.assetValue ?? null,
      lowStockThreshold:
        (props.stockItem as StockItemResponse & { lowStockThreshold?: number })
          ?.lowStockThreshold ?? 5,
      branchStocks: getDefaultBranchStocks()
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const imageUpload = useStockFormImage({
    currentImageUrl: form.watch('imageUrl'),
    onImageChange: (url) => form.setValue('imageUrl', url, { shouldDirty: true })
  });

  const handleSubmit = form.handleSubmit((data) => {
    const basePayload = {
      name: data.name,
      category: data.category || null,
      imageUrl: data.imageUrl || null,
      sku: data.sku || null,
      vendor: data.vendor || null,
      description: data.description || null,
      assetValue: data.assetValue ?? 0,
      lowStockThreshold: data.lowStockThreshold ?? 5
    };

    if (props.mode === 'create') {
      const branchStocksPayload = data.branchStocks
        .filter((bs) => bs.quantity !== null && bs.quantity > 0)
        .map((bs) => ({
          branchId: bs.branchId,
          quantity: bs.quantity ?? 0
        }));

      createMutation.mutate({
        ...basePayload,
        branchStocks:
          branchStocksPayload.length > 0 ? branchStocksPayload : undefined
      });
    } else if (props.stockItem) {
      updateMutation.mutate({
        stockItemId: props.stockItem.id,
        body: basePayload
      });

      for (const branchStock of data.branchStocks) {
        const existing = existingBranchStocks.find(
          (bs) => bs.branchId === branchStock.branchId
        );
        const newQuantity = branchStock.quantity ?? 0;

        if (existing) {
          if (existing.quantity !== newQuantity) {
            updateBranchStockMutation.mutate({
              stockItemId: props.stockItem.id,
              branchId: branchStock.branchId,
              body: { quantity: newQuantity }
            });
          }
        } else if (newQuantity > 0) {
          addBranchStockMutation.mutate({
            stockItemId: props.stockItem.id,
            body: {
              branchId: branchStock.branchId,
              quantity: newQuantity
            }
          });
        }
      }

      toast.success(t('stock.form.updateSuccess'));
      navigate({ to: '/stock' });
    }
  });

  const isLoading =
    createMutation.isPending ||
    updateMutation.isPending ||
    addBranchStockMutation.isPending ||
    updateBranchStockMutation.isPending;
  const hasChanges = form.formState.isDirty;

  const pageTitle =
    props.mode === 'create'
      ? t('stock.form.createTitle')
      : t('stock.form.editTitle');

  const BackIcon = i18n.dir() === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  return (
    <div className="flex h-full flex-col bg-background-base">
      <header className="sticky top-0 z-20 border-b bg-background-base/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-6 py-3">
          <Button
            type="button"
            variant="outline"
            size="equal"
            onClick={() => navigate({ to: '/stock' })}
            className="shrink-0"
          >
            <BackIcon size={20} weight="regular" />
          </Button>
          <div className="min-w-0 flex-1">
            <TruncateText
              as="h1"
              className="text-lg font-semibold text-text-primary"
            >
              {pageTitle}
            </TruncateText>
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isLoading}
            disabled={!hasChanges}
            onClick={handleSubmit}
            className="shrink-0 md:min-w-32"
          >
            <FloppyDiskIcon className="size-5 md:hidden" weight="bold" />
            <span className="hidden md:inline">{t('common.save')}</span>
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        <Form form={form} onSubmit={handleSubmit}>
          <div className="mx-auto max-w-6xl p-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
              <div className="space-y-6">
                <section>
                  <SectionHeader
                    icon={PackageIcon}
                    title={t('stock.form.productDetails')}
                    subtitle={t('stock.form.productDetailsSubtitle')}
                  />
                  <Card className="mt-4 overflow-hidden">
                    <CardContent className="space-y-5">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.name')} *
                              </FormLabel>
                              <FormControl>
                                <Input
                                  autoFocus
                                  placeholder={t('stock.form.namePlaceholder')}
                                  className="h-11"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="category"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.category')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  list="categories-list"
                                  placeholder={t('stock.form.categoryPlaceholder')}
                                  className="h-11"
                                  {...field}
                                />
                              </FormControl>
                              <datalist id="categories-list">
                                {categories.map((cat) => (
                                  <option key={cat} value={cat} />
                                ))}
                              </datalist>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="sku"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.sku')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder={t('stock.form.skuPlaceholder')}
                                  className="h-11"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="vendor"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.vendor')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  list="vendors-list"
                                  placeholder={t('stock.form.vendorPlaceholder')}
                                  className="h-11"
                                  {...field}
                                />
                              </FormControl>
                              <datalist id="vendors-list">
                                {vendors.map((v) => (
                                  <option key={v} value={v} />
                                ))}
                              </datalist>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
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
                          control={form.control}
                          name="assetValue"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.price')} *
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="0"
                                  className="h-11"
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
                          control={form.control}
                          name="lowStockThreshold"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                {t('stock.form.lowStockThreshold')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="5"
                                  className="h-11"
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

              <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
                <ProductImageUpload
                  imageUrl={form.watch('imageUrl')}
                  onUpload={imageUpload.handleUpload}
                  onDelete={
                    form.watch('imageUrl')
                      ? imageUpload.handleDelete
                      : undefined
                  }
                  isUploading={imageUpload.isUploading}
                />

                {branches.length > 0 && (
                  <Card>
                    <CardContent className="space-y-3">
                      <h3 className="text-sm font-medium text-text-primary">
                        {t('stock.form.branchStockSimple')}
                      </h3>
                      <div className="space-y-3">
                        {branches.map((branch, index) => (
                          <div key={branch.id} className="space-y-2">
                            <span className="text-sm font-medium text-text-secondary">
                              {branch.name}
                            </span>
                            <FormField
                              control={form.control}
                              name={`branchStocks.${index}.quantity`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  placeholder={t('stock.form.quantity')}
                                  className="h-9"
                                  value={field.value ?? ''}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.onChange(
                                      value === '' ? null : parseInt(value)
                                    );
                                  }}
                                />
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
