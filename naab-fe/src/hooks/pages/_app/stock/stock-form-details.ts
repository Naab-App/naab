import { useTranslation } from 'react-i18next';
import {
  parseNullableFloatInput,
  parseNullableIntInput
} from '@/hooks/pages/_app/stock/stock-form-fields';

export function useStockFormDetails() {
  const { t } = useTranslation();

  return {
    t,
    parseNullableFloatInput,
    parseNullableIntInput
  };
}
