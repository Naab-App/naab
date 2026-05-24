import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import { cn } from '@/utils/common/cn';

export const WORKSPACE_VISIT_ACTION_LABEL_ROW = cn(
  'justify-start pe-3 ps-2.5 text-[13px] font-medium',
  'gap-x-1.5'
);

export const WORKSPACE_OUTLINE_CONTROL_CLASS = cn(
  WORKSPACE_VISIT_ACTION_LABEL_ROW,
  'h-9 min-h-9 min-w-0 rounded-lg border-border-default bg-background-base text-text-primary shadow-none'
);

export const EMPTY_STOCK_ITEMS: VisitStockItem[] = [];
