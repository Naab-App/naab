import { useEffect, useMemo, useState } from 'react';
import type { StockItemResponse } from '@/lib/convex/api';
import { api } from '@/lib/convex/live-data';
import {
  type StockFormInputSchema,
  type StockFormSchema,
  createStockFormSchema
} from '@/schemas/pages/_app/stock/stock-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Icon } from '@phosphor-icons/react';
import { ArrowLeftIcon, ArrowRightIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import type { UseFormReturn } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { parseNumeric } from '@/utils/common/currency';

interface UseStockFormImageOptions {
  currentImageUrl: string;
  currentImageStorageId: string | null;
  onImageChange: (value: {
    imageUrl: string;
    imageStorageId: string | null;
  }) => void;
}

export function useStockFormImage(options: UseStockFormImageOptions) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleUpload = async (file: File, _previewUrl: string) => {
    setIsUploading(true);
    try {
      const { uploadUrl } = await api.stock.functions.generateStockUploadUrl();
      const uploadResponse = await fetch(uploadUrl, {
        method: 'POST',
        headers: file.type ? { 'Content-Type': file.type } : undefined,
        body: file
      });
      if (!uploadResponse.ok) {
        throw new Error('Stock image upload failed');
      }
      const uploadResult = (await uploadResponse.json()) as {
        storageId?: string;
      };
      if (!uploadResult.storageId) {
        throw new Error('Stock image upload did not return a storage id');
      }
      const previewUrl = URL.createObjectURL(file);

      options.onImageChange({
        imageUrl: previewUrl,
        imageStorageId: uploadResult.storageId
      });
    } catch (error) {
      console.error('Upload failed:', error);
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      options.onImageChange({
        imageUrl: '',
        imageStorageId: null
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    isUploading,
    isDeleting,
    handleUpload,
    handleDelete
  };
}

export interface StockFormPageOptions {
  stockItem?: StockItemResponse;
  mode: 'create' | 'edit';
}

interface StockFormPageHook {
  form: UseFormReturn<StockFormInputSchema, unknown, StockFormSchema>;
  imageUpload: ReturnType<typeof useStockFormImage>;
  branches: { id: string; name: string }[];
  isLoading: boolean;
  hasChanges: boolean;
  pageTitle: string;
  submitLabel: string;
  BackIcon: Icon;
  handleSubmit: () => void;
  handleNavigateBack: () => void;
}

export function useStockFormPage(
  options: StockFormPageOptions
): StockFormPageHook {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const { data: branchesData } = api.branches.hooks.useGetBranches();

  const branches = branchesData?.data ?? [];

  const createMutation = api.stock.hooks.useCreateStockItem({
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

  const existingBranchStocks = options.stockItem?.branchStocks ?? [];

  const defaultBranchStocks = useMemo<StockFormInputSchema['branchStocks']>(
    () =>
      branches.map((branch) => {
        const existing = existingBranchStocks.find(
          (bs) => bs.branchId === branch.id
        );

        return {
          branchId: branch.id,
          quantity: existing?.quantity ?? 0
        };
      }),
    [branches, options.stockItem?.branchStocks]
  );

  const formSchema = useMemo(() => createStockFormSchema(t), [t]);

  const form = useForm<StockFormInputSchema, unknown, StockFormSchema>({
    defaultValues: {
      name: options.stockItem?.name ?? '',
      category: options.stockItem?.category ?? '',
      imageUrl: options.stockItem?.imageUrl ?? '',
      imageStorageId: options.stockItem?.imageStorageId ?? null,
      sku: options.stockItem?.sku ?? '',
      vendor: options.stockItem?.vendor ?? '',
      description: options.stockItem?.description ?? '',
      assetValue:
        options.stockItem?.assetValue != null
          ? parseNumeric(options.stockItem.assetValue)
          : null,
      lowStockThreshold:
        (
          options.stockItem as StockItemResponse & {
            lowStockThreshold?: number;
          }
        )?.lowStockThreshold ?? null,
      branchStocks: defaultBranchStocks
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (branches.length === 0) return;

    const nextBranchStocks = defaultBranchStocks;
    const currentBranchStocks = form.getValues('branchStocks');
    const shouldSyncBranchStocks =
      currentBranchStocks.length !== nextBranchStocks.length ||
      currentBranchStocks.some((branchStock, index) => {
        const nextBranchStock = nextBranchStocks[index];

        if (!nextBranchStock) return true;

        return (
          branchStock?.branchId !== nextBranchStock.branchId ||
          (!form.formState.isDirty &&
            branchStock?.quantity !== nextBranchStock.quantity)
        );
      });

    if (!shouldSyncBranchStocks) return;

    form.setValue('branchStocks', nextBranchStocks, {
      shouldDirty: false,
      shouldTouch: false,
      shouldValidate: false
    });
  }, [branches.length, defaultBranchStocks, form, form.formState.isDirty]);

  const imageUpload = useStockFormImage({
    currentImageUrl: form.watch('imageUrl'),
    currentImageStorageId: form.watch('imageStorageId'),
    onImageChange: ({ imageUrl, imageStorageId }) => {
      form.setValue('imageUrl', imageUrl, { shouldDirty: true });
      form.setValue('imageStorageId', imageStorageId, { shouldDirty: true });
    }
  });

  const handleSubmit = form.handleSubmit(async (data) => {
    const basePayload = {
      name: data.name,
      category: data.category || null,
      imageStorageId: data.imageStorageId,
      sku: data.sku || null,
      vendor: data.vendor || null,
      description: data.description || null,
      assetValue: parseNumeric(data.assetValue ?? 0),
      lowStockThreshold: data.lowStockThreshold ?? 0
    };

    if (options.mode === 'create') {
      const branchStocksPayload = data.branchStocks
        .filter((bs) => bs.quantity !== null && bs.quantity > 0)
        .map((bs) => ({
          branchId: bs.branchId,
          quantity: bs.quantity ?? 0
        }));

      await createMutation.mutateAsync({
        ...basePayload,
        branchStocks:
          branchStocksPayload.length > 0 ? branchStocksPayload : undefined
      });
      toast.success(t('stock.form.createSuccess'));
      navigate({ to: '/stock' });
    } else if (options.stockItem) {
      await updateMutation.mutateAsync({
        stockItemId: options.stockItem.id,
        body: basePayload
      });

      const branchStockMutations: Promise<unknown>[] = [];
      for (const branchStock of data.branchStocks) {
        const existing = existingBranchStocks.find(
          (bs) => bs.branchId === branchStock.branchId
        );
        const newQuantity = branchStock.quantity ?? 0;

        if (existing) {
          if (existing.quantity !== newQuantity) {
            branchStockMutations.push(
              updateBranchStockMutation.mutateAsync({
                stockItemId: options.stockItem.id,
                branchId: branchStock.branchId,
                body: { quantity: newQuantity }
              })
            );
          }
        } else if (newQuantity > 0) {
          branchStockMutations.push(
            addBranchStockMutation.mutateAsync({
              stockItemId: options.stockItem.id,
              body: {
                branchId: branchStock.branchId,
                quantity: newQuantity
              }
            })
          );
        }
      }
      await Promise.all(branchStockMutations);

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
    options.mode === 'create'
      ? t('stock.form.createTitle')
      : t('stock.form.editTitle');

  const submitLabel =
    options.mode === 'create' ? t('stock.action.addStock') : t('common.save');

  const BackIcon = i18n.dir() === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  const handleNavigateBack = () => navigate({ to: '/stock' });

  return {
    form,
    imageUpload,
    branches,
    isLoading,
    hasChanges,
    pageTitle,
    submitLabel,
    BackIcon,
    handleSubmit,
    handleNavigateBack
  };
}
