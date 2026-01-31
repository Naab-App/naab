import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BuildingsIcon,
  FloppyDiskIcon,
  PackageIcon
} from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { StockItemResponse } from '@/api/stock';
import { Form } from '@/components/common/form-wrapper';
import { ProductImageUpload } from '@/components/common/product-image-upload';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useStockFormImage } from '@/hooks/pages/_app/stock/stock-form';

import { SectionHeader } from './section-header';

interface StockFormValues {
  name: string;
  category: string;
  imageUrl: string;
  sku: string;
  vendor: string;
  description: string;
  assetValue: number | null;
  quantity: number | null;
  lowStockThreshold: number;
  branchId: string;
}

interface StockFormPageProps {
  stockItem?: StockItemResponse;
  mode: 'create' | 'edit';
}

export function StockFormPage(props: StockFormPageProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const { data: categoriesData } = api.stock.useGetStockCategories();
  const { data: vendorsData } = api.stock.useGetStockVendors();
  const { data: branchesData } = api.branches.useGetBranches();

  const categories: string[] =
    (categoriesData as { data: string[] } | undefined)?.data ?? [];
  const vendors: string[] =
    (vendorsData as { data: string[] } | undefined)?.data ?? [];
  const branches = branchesData?.data ?? [];

  const createMutation = api.stock.useCreateStockItem({
    onSuccess: () => {
      toast.success(t('stock.form.createSuccess'));
      navigate({ to: '/stock' });
    },
    onError: () => {
      toast.error(t('stock.form.createError'));
    }
  });

  const updateMutation = api.stock.useUpdateStockItem({
    onSuccess: () => {
      toast.success(t('stock.form.updateSuccess'));
      navigate({ to: '/stock' });
    },
    onError: () => {
      toast.error(t('stock.form.updateError'));
    }
  });

  const defaultBranchStock = props.stockItem?.branchStocks?.[0];

  const form = useForm<StockFormValues>({
    defaultValues: {
      name: props.stockItem?.name ?? '',
      category: props.stockItem?.category ?? '',
      imageUrl: props.stockItem?.imageUrl ?? '',
      sku: props.stockItem?.sku ?? '',
      vendor: props.stockItem?.vendor ?? '',
      description: props.stockItem?.description ?? '',
      assetValue: props.stockItem?.assetValue ?? null,
      quantity: defaultBranchStock?.quantity ?? null,
      lowStockThreshold: defaultBranchStock?.lowStockThreshold ?? 5,
      branchId: defaultBranchStock?.branchId ?? branches[0]?.id ?? ''
    }
  });

  const imageUpload = useStockFormImage({
    currentImageUrl: form.watch('imageUrl'),
    onImageChange: (url) => form.setValue('imageUrl', url)
  });

  const handleSubmit = form.handleSubmit((data) => {
    const basePayload = {
      name: data.name,
      category: data.category || null,
      imageUrl: data.imageUrl || null,
      sku: data.sku || null,
      vendor: data.vendor || null,
      description: data.description || null,
      assetValue: data.assetValue ?? 0
    };

    if (props.mode === 'create') {
      createMutation.mutate({
        ...basePayload,
        branchStocks: data.branchId
          ? [
            {
              branchId: data.branchId,
              quantity: data.quantity ?? 0,
              lowStockThreshold: data.lowStockThreshold
            }
          ]
          : undefined
      });
    } else if (props.stockItem) {
      updateMutation.mutate({
        stockItemId: props.stockItem.id,
        body: basePayload
      });
    }
  });

  const isLoading = createMutation.isPending || updateMutation.isPending;
  const hasChanges = form.formState.isDirty;

  const pageTitle =
    props.mode === 'create'
      ? t('stock.form.createTitle')
      : t('stock.form.editTitle');

  const BackIcon = i18n.dir() === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  return (
    <div className="flex h-full flex-col bg-background-base">
      <header className="sticky top-0 z-20 border-b bg-background-base/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-6 py-3">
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
            <h1 className="truncate text-lg font-semibold text-text-primary">
              {pageTitle}
            </h1>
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
          <div className="mx-auto max-w-5xl p-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
              <div className="space-y-6">
                <section>
                  <SectionHeader
                    icon={PackageIcon}
                    title={t('stock.form.productDetails')}
                    subtitle={t('stock.form.productDetailsSubtitle')}
                  />
                  <Card className="mt-4 overflow-hidden">
                    <CardContent className="space-y-5 pt-6">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="name"
                          rules={{ required: true }}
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

                      <FormField
                        control={form.control}
                        name="assetValue"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">
                              {t('stock.form.assetValue')}
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={0}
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
                    </CardContent>
                  </Card>
                </section>

                {props.mode === 'create' && (
                  <section>
                    <SectionHeader
                      icon={BuildingsIcon}
                      title={t('stock.form.branchStock')}
                      subtitle={t('stock.form.branchStockDescription')}
                    />
                    <Card className="mt-4 overflow-hidden">
                      <CardContent className="space-y-5 pt-6">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <FormField
                            control={form.control}
                            name="branchId"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm font-medium">
                                  {t('stock.form.branch')}
                                </FormLabel>
                                <Select
                                  value={field.value}
                                  onValueChange={field.onChange}
                                >
                                  <FormControl>
                                    <SelectTrigger className="h-11">
                                      <SelectValue
                                        placeholder={t('stock.form.selectBranch')}
                                      />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {branches.map((branch) => (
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
                          <FormField
                            control={form.control}
                            name="quantity"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm font-medium">
                                  {t('stock.form.quantity')}
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    min={0}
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
                        </div>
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
                                  min={0}
                                  placeholder="5"
                                  className="h-11 max-w-48"
                                  {...field}
                                  onChange={(e) =>
                                    field.onChange(parseInt(e.target.value) || 0)
                                  }
                                />
                              </FormControl>
                              <p className="mt-1.5 text-xs text-text-tertiary">
                                {t('stock.form.lowStockThresholdDescription')}
                              </p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </CardContent>
                    </Card>
                  </section>
                )}
              </div>

              <div className="lg:sticky lg:top-20 lg:self-start">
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
              </div>
            </div>
          </div>
        </Form>
      </div>
    </div>
  );
}
