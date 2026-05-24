import type {
  StockFormInputSchema,
  StockFormSchema
} from '@/schemas/pages/_app/stock/stock-form';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { useStockFormImage } from '@/hooks/pages/_app/stock/stock-form';
import { parseNullableIntInput } from '@/hooks/pages/_app/stock/stock-form-fields';

interface StockFormSidebarHookOptions {
  form: UseFormReturn<StockFormInputSchema, unknown, StockFormSchema>;
  imageUpload: ReturnType<typeof useStockFormImage>;
  branches: { id: string; name: string }[];
}

export function useStockFormSidebar(props: StockFormSidebarHookOptions) {
  const { t } = useTranslation();
  const imageUrl = props.form.watch('imageUrl');

  return {
    t,
    imageUrl,
    hasImage: Boolean(imageUrl),
    parseNullableIntInput,
    showBranchStock: props.branches.length > 0,
    branches: props.branches,
    imageUpload: props.imageUpload
  };
}
