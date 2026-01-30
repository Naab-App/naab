import { api } from '@/api';
import type { StockItemResponse, StockStatus } from '@/api/stock';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { AvatarUpload } from '@/components/common/avatar-upload';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useStockFormImage } from '@/hooks/pages/_app/stock/stock-form';

interface StockFormValues {
  name: string;
  category: string;
  imageUrl: string;
  sku: string;
  vendor: string;
  description: string;
  tags: string[];
  assetValue: number;
  status: StockStatus;
  quantity: number;
  branchId: string;
}

interface StockFormPageProps {
  stockItem?: StockItemResponse;
  mode: 'create' | 'edit';
}

export function StockFormPage(props: StockFormPageProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { data: categoriesData } = api.stock.useGetStockCategories();
  const { data: vendorsData } = api.stock.useGetStockVendors();
  const { data: branchesData } = api.branches.useGetBranches();

  const categories = categoriesData?.data ?? [];
  const vendors = vendorsData?.data ?? [];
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
      tags: props.stockItem?.tags ?? [],
      assetValue: props.stockItem?.assetValue ?? 0,
      status: (defaultBranchStock?.status as StockStatus) ?? 'in_stock',
      quantity: defaultBranchStock?.quantity ?? 0,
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
      tags: data.tags.length > 0 ? data.tags : null,
      assetValue: data.assetValue
    };

    if (props.mode === 'create') {
      createMutation.mutate({
        ...basePayload,
        branchStocks: data.branchId
          ? [
              {
                branchId: data.branchId,
                quantity: data.quantity,
                status: data.status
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

  return (
    <div className="container max-w-6xl py-6">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate({ to: '/stock' })}
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-semibold">
            {props.mode === 'create'
              ? t('stock.form.createTitle')
              : t('stock.form.editTitle')}
          </h1>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => navigate({ to: '/stock' })}
            disabled={isLoading}
          >
            {t('common.cancel')}
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? t('common.saving') : t('common.save')}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
          {/* Left Column - Image, Status, Tags */}
          <div className="space-y-6">
            {/* Image Upload Card */}
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-6">
                <AvatarUpload
                  name={form.watch('name') || 'Stock Item'}
                  imageUrl={form.watch('imageUrl')}
                  className="mb-4"
                  avatarClassName="h-40 w-40 rounded-lg"
                  fallbackClassName="rounded-lg"
                  onUpload={imageUpload.handleUpload}
                  onDelete={
                    form.watch('imageUrl')
                      ? imageUpload.handleDelete
                      : undefined
                  }
                  isUploading={imageUpload.isUploading}
                  isDeleting={imageUpload.isDeleting}
                />
                <p className="text-muted-foreground text-center text-sm">
                  {t('stock.form.imageHint')}
                </p>
              </CardContent>
            </Card>

            {/* Status Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t('stock.form.status')}</CardTitle>
              </CardHeader>
              <CardContent>
                <Controller
                  name="status"
                  control={form.control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="in_stock">
                          {t('stock.status.in_stock')}
                        </SelectItem>
                        <SelectItem value="low_stock">
                          {t('stock.status.low_stock')}
                        </SelectItem>
                        <SelectItem value="out_of_stock">
                          {t('stock.status.out_of_stock')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </CardContent>
            </Card>

            {/* Tags Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t('stock.form.tags')}</CardTitle>
              </CardHeader>
              <CardContent>
                <Controller
                  name="tags"
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      placeholder={t('stock.form.tagsPlaceholder')}
                      value={field.value.join(', ')}
                      onChange={(e) => {
                        const tags = e.target.value
                          .split(',')
                          .map((tag) => tag.trim())
                          .filter(Boolean);
                        field.onChange(tags);
                      }}
                    />
                  )}
                />
                <p className="text-muted-foreground mt-2 text-xs">
                  {t('stock.form.tagsHint')}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Product Details */}
          <div className="space-y-6">
            {/* Product Details Card */}
            <Card>
              <CardHeader>
                <CardTitle>{t('stock.form.productDetails')}</CardTitle>
                <CardDescription>
                  {t('stock.form.productDetailsDescription')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">{t('stock.form.name')} *</Label>
                    <Input
                      id="name"
                      {...form.register('name', { required: true })}
                      placeholder={t('stock.form.namePlaceholder')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">{t('stock.form.category')}</Label>
                    <Controller
                      name="category"
                      control={form.control}
                      render={({ field }) => (
                        <Input
                          id="category"
                          {...field}
                          list="categories-list"
                          placeholder={t('stock.form.categoryPlaceholder')}
                        />
                      )}
                    />
                    <datalist id="categories-list">
                      {categories.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="sku">{t('stock.form.sku')}</Label>
                    <Input
                      id="sku"
                      {...form.register('sku')}
                      placeholder={t('stock.form.skuPlaceholder')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vendor">{t('stock.form.vendor')}</Label>
                    <Controller
                      name="vendor"
                      control={form.control}
                      render={({ field }) => (
                        <Input
                          id="vendor"
                          {...field}
                          list="vendors-list"
                          placeholder={t('stock.form.vendorPlaceholder')}
                        />
                      )}
                    />
                    <datalist id="vendors-list">
                      {vendors.map((v) => (
                        <option key={v} value={v} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">{t('stock.form.description')}</Label>
                  <Textarea
                    id="description"
                    {...form.register('description')}
                    placeholder={t('stock.form.descriptionPlaceholder')}
                    rows={4}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="assetValue">{t('stock.form.assetValue')}</Label>
                    <Input
                      id="assetValue"
                      type="number"
                      min={0}
                      {...form.register('assetValue', { valueAsNumber: true })}
                      placeholder="0"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Branch Stock Card (only for create mode) */}
            {props.mode === 'create' && (
              <Card>
                <CardHeader>
                  <CardTitle>{t('stock.form.branchStock')}</CardTitle>
                  <CardDescription>
                    {t('stock.form.branchStockDescription')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="branchId">{t('stock.form.branch')}</Label>
                      <Controller
                        name="branchId"
                        control={form.control}
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger>
                              <SelectValue
                                placeholder={t('stock.form.selectBranch')}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {branches.map((branch) => (
                                <SelectItem key={branch.id} value={branch.id}>
                                  {branch.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="quantity">{t('stock.form.quantity')}</Label>
                      <Input
                        id="quantity"
                        type="number"
                        min={0}
                        {...form.register('quantity', { valueAsNumber: true })}
                        placeholder="0"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
