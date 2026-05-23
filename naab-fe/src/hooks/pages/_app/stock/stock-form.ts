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
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import {
  buildDefaultBranchStocks,
  shouldSyncStockFormBranchStocks,
  syncStockFormBranchStocks
} from '@/hooks/pages/_app/stock/stock-form-branch-stocks';
import {
  type StockFormImageHook,
  useStockFormImage
} from '@/hooks/pages/_app/stock/stock-form-image';
import { canManageBranchStocks } from '@/hooks/pages/_app/stock/stock-form-permissions';
import {
  showStockFormErrorToast,
  showStockFormSuccessToast,
  submitStockFormCreate,
  submitStockFormUpdate
} from '@/hooks/pages/_app/stock/stock-form-submit';
import { parseNumeric } from '@/utils/common/currency';

export { useStockFormImage };
export type { StockFormImageHook };

export interface StockFormPageOptions {
  stockItem?: StockItemResponse;
  mode: 'create' | 'edit';
}

interface StockFormPageHook {
  form: UseFormReturn<StockFormInputSchema, unknown, StockFormSchema>;
  imageUpload: StockFormImageHook;
  branches: { id: string; name: string }[];
  isLoading: boolean;
  hasChanges: boolean;
  pageTitle: string;
  submitLabel: string;
  BackIcon: Icon;
  handleSubmit: () => void;
  handleNavigateBack: () => void;
}

function resolveStockFormLowStockThreshold(stockItem?: StockItemResponse) {
  return (
    stockItem as StockItemResponse & {
      lowStockThreshold?: number;
    }
  )?.lowStockThreshold ?? null;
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

  const defaultBranchStocks = useMemo(
    () => buildDefaultBranchStocks(branches, existingBranchStocks),
    [branches, existingBranchStocks]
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
      lowStockThreshold: resolveStockFormLowStockThreshold(props.stockItem),
      branchStocks: defaultBranchStocks
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (branches.length === 0) return;

    const currentBranchStocks = form.getValues('branchStocks');
    const shouldSync = shouldSyncStockFormBranchStocks({
      currentBranchStocks,
      nextBranchStocks: defaultBranchStocks,
      isDirty: form.formState.isDirty
    });

    if (!shouldSync) return;

    syncStockFormBranchStocks(form, defaultBranchStocks);
  }, [branches.length, defaultBranchStocks, form, form.formState.isDirty]);

  const imageUpload = useStockFormImage({
    onImageChange: ({ imageUrl, imageStorageId }) => {
      form.setValue('imageUrl', imageUrl, { shouldDirty: true });
      form.setValue('imageStorageId', imageStorageId, { shouldDirty: true });
    }
  });

  const handleSubmit = form.handleSubmit(async (data) => {
    setIsSaving(true);

    if (props.mode === 'create') {
      await submitStockFormCreate({
        data,
        createStockItem,
        onSuccess: () => {
          showStockFormSuccessToast('create', t);
          navigate({ to: '/stock' });
        },
        onError: () => {
          showStockFormErrorToast('create', t);
        }
      });
      setIsSaving(false);

      return;
    }

    if (!props.stockItem) {
      setIsSaving(false);

      return;
    }

    await submitStockFormUpdate({
      data,
      stockItem: props.stockItem,
      canManageBranchStock,
      existingBranchStocks,
      updateStockItem,
      addBranchStock,
      updateBranchStock,
      onSuccess: () => {
        showStockFormSuccessToast('edit', t);
        navigate({ to: '/stock' });
      },
      onError: () => {
        showStockFormErrorToast('edit', t);
      }
    });
    setIsSaving(false);
  });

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
    isLoading: isSaving,
    hasChanges: form.formState.isDirty,
    pageTitle,
    submitLabel,
    BackIcon,
    handleSubmit,
    handleNavigateBack
  };
}
