import { useEffect, useMemo, useState } from 'react';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import {
  type StockItemResponse,
  hooks as stockHooks
} from '@/lib/convex/data/stock';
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
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { canManageBranchStocks } from '@/hooks/pages/_app/stock/stock-form-permissions';
import { parseNumeric } from '@/utils/common/currency';

interface StockFormImagePropsHook {
  currentImageUrl: string;
  currentImageStorageId: string | null;
  onImageChange: (value: {
    imageUrl: string;
    imageStorageId: string | null;
  }) => void;
}

export function useStockFormImage(props: StockFormImagePropsHook) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const generateUploadUrl = stockHooks.useGenerateStockUploadUrl();

  const handleUpload = async (file: File, _previewUrl: string) => {
    setIsUploading(true);
    try {
      const { uploadUrl } = await generateUploadUrl.mutateAsync(undefined);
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

      props.onImageChange({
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
      props.onImageChange({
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
  props: StockFormPageOptions
): StockFormPageHook {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const permissions = usePermissions();
  const canManageBranchStock = canManageBranchStocks({
    mode: props.mode,
    isPermissionsReady: permissions.isPermissionsReady,
    hasStockUpdatePermission: permissions.hasPermission(
      PERMISSIONS.STOCK_UPDATE
    ),
    hasStockRefillPermission: permissions.hasPermission(
      PERMISSIONS.STOCK_REFILL
    )
  });
  const branchesQuery = branchesHooks.useGetBranches(undefined, {
    enabled: canManageBranchStock
  });
  const branches = canManageBranchStock ? (branchesQuery.data?.data ?? []) : [];

  const createStockItem = stockHooks.useCreateStockItem();
  const updateStockItem = stockHooks.useUpdateStockItem();
  const addBranchStock = stockHooks.useAddBranchStock();
  const updateBranchStock = stockHooks.useUpdateBranchStock();

  const [isSaving, setIsSaving] = useState(false);

  const existingBranchStocks = props.stockItem?.branchStocks ?? [];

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
    [branches, props.stockItem?.branchStocks]
  );

  const formSchema = useMemo(() => createStockFormSchema(t), [t]);

  const form = useForm<StockFormInputSchema, unknown, StockFormSchema>({
    defaultValues: {
      name: props.stockItem?.name ?? '',
      imageUrl: props.stockItem?.imageUrl ?? '',
      imageStorageId: props.stockItem?.imageStorageId ?? null,
      description: props.stockItem?.description ?? '',
      assetValue:
        props.stockItem?.assetValue != null
          ? parseNumeric(props.stockItem.assetValue)
          : null,
      lowStockThreshold:
        (
          props.stockItem as StockItemResponse & {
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
    setIsSaving(true);
    const basePayload = {
      name: data.name,
      imageStorageId: data.imageStorageId,
      description: data.description || null,
      assetValue: parseNumeric(data.assetValue ?? 0),
      lowStockThreshold: data.lowStockThreshold ?? 0
    };

    if (props.mode === 'create') {
      const branchStocksPayload = data.branchStocks
        .filter((bs) => bs.quantity !== null && bs.quantity > 0)
        .map((bs) => ({
          branchId: bs.branchId,
          quantity: bs.quantity ?? 0
        }));

      try {
        await createStockItem.mutateAsync({
          ...basePayload,
          branchStocks:
            branchStocksPayload.length > 0 ? branchStocksPayload : undefined
        });
        toast.success(t('stock.form.createSuccess'));
        navigate({ to: '/stock' });
      } catch {
        toast.error(t('stock.form.createError'));
      } finally {
        setIsSaving(false);
      }
    } else if (props.stockItem) {
      try {
        await updateStockItem.mutateAsync({
          stockItemId: props.stockItem.id,
          body: basePayload
        });

        if (canManageBranchStock) {
          const branchStockMutations: Promise<unknown>[] = [];
          for (const branchStock of data.branchStocks) {
            const existing = existingBranchStocks.find(
              (bs) => bs.branchId === branchStock.branchId
            );
            const newQuantity = branchStock.quantity ?? 0;

            if (existing) {
              if (existing.quantity !== newQuantity) {
                branchStockMutations.push(
                  updateBranchStock.mutateAsync({
                    stockItemId: props.stockItem.id,
                    branchId: branchStock.branchId,
                    body: { quantity: newQuantity }
                  })
                );
              }
            } else if (newQuantity > 0) {
              branchStockMutations.push(
                addBranchStock.mutateAsync({
                  stockItemId: props.stockItem.id,
                  body: {
                    branchId: branchStock.branchId,
                    quantity: newQuantity
                  }
                })
              );
            }
          }
          await Promise.all(branchStockMutations);
        }

        toast.success(t('stock.form.updateSuccess'));
        navigate({ to: '/stock' });
      } catch {
        toast.error(t('stock.form.updateError'));
      } finally {
        setIsSaving(false);
      }
    } else {
      setIsSaving(false);
    }
  });

  const isLoading = isSaving;
  const hasChanges = form.formState.isDirty;

  const pageTitle =
    props.mode === 'create'
      ? t('stock.form.createTitle')
      : t('stock.form.editTitle');

  const submitLabel =
    props.mode === 'create' ? t('stock.action.addStock') : t('common.save');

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
