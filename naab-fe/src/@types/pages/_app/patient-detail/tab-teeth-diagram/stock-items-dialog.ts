import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';

export interface DraftStockItem extends VisitStockItem {
  assetValue?: number | string;
}
