import { useMemo, useState } from 'react';
import { api } from '@/api';
import type { StockItemResponse } from '@/api/stock/types';
import { parseNumeric } from '@/utils/common/currency';
import { getPublicUrlFromPresignedUrl } from '@/api/uploads/requests';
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

interface UseStockFormImageParams {
  currentImageUrl: string;
  onImageChange: (url: string) => void;
}

export function useStockFormImage(params: UseStockFormImageParams) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const presignedUrlMutation = api.uploads.hooks.usePresignedUploadUrl();

  const handleUpload = async (file: File, _previewUrl: string) => {
    setIsUploading(true);
    try {
      const result = await presignedUrlMutation.mutateAsync({
        category: 'document',
        fileName: file.name,
        contentType: file.type
      });
      const publicUrl = getPublicUrlFromPresignedUrl(result.uploadUrl);

      await fetch(result.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type
        }
      });

      params.onImageChange(publicUrl);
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
      params.onImageChange('');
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

export interface StockFormPageProps {
  stockItem?: StockItemResponse;
  mode: 'create' | 'edit';
}

interface StockFormPageHook {
  form: UseFormReturn<StockFormInputSchema, unknown, StockFormSchema>;
  imageUpload: ReturnType<typeof useStockFormImage>;
  categories: string[];
  vendors: string[];
  branches: { id: string; name: string }[];
  isLoading: boolean;
  hasChanges: boolean;
  pageTitle: string;
  BackIcon: Icon;
  handleSubmit: () => void;
  handleNavigateBack: () => void;
}

export function useStockFormPage(props: StockFormPageProps): StockFormPageHook {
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

  const getDefaultBranchStocks = (): StockFormInputSchema['branchStocks'] => {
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

  const form = useForm<StockFormInputSchema, unknown, StockFormSchema>({
    defaultValues: {
      name: props.stockItem?.name ?? '',
      category: props.stockItem?.category ?? '',
      imageUrl: props.stockItem?.imageUrl ?? '',
      sku: props.stockItem?.sku ?? '',
      vendor: props.stockItem?.vendor ?? '',
      description: props.stockItem?.description ?? '',
      assetValue: props.stockItem?.assetValue
        ? parseNumeric(props.stockItem.assetValue)
        : null,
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
    onImageChange: (url) =>
      form.setValue('imageUrl', url, { shouldDirty: true })
  });

  const handleSubmit = form.handleSubmit((data) => {
    const basePayload = {
      name: data.name,
      category: data.category || null,
      imageUrl: data.imageUrl || null,
      sku: data.sku || null,
      vendor: data.vendor || null,
      description: data.description || null,
      assetValue: parseNumeric(data.assetValue ?? 0),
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

  const handleNavigateBack = () => navigate({ to: '/stock' });

  return {
    form,
    imageUpload,
    categories,
    vendors,
    branches,
    isLoading,
    hasChanges,
    pageTitle,
    BackIcon,
    handleSubmit,
    handleNavigateBack
  };
}
