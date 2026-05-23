import type { ClinicSelectionItem as ConvexClinicSelectionItem } from '@/lib/convex/data/clinics';

export interface SelectClinicUnifiedListItem {
  type: 'invitation' | 'clinic';
  id: string;
  organizationId: string;
  name: string;
  ownerName: string | null;
  logo: string | null;
  role?: string | null;
  hasAccess?: boolean;
}

export function partitionClinicSelectionItems(params: {
  clinicsData: ConvexClinicSelectionItem[] | undefined;
  leavingIds: Set<string>;
  leavingInvitations: Record<string, ConvexClinicSelectionItem>;
}): {
  activeItems: ConvexClinicSelectionItem[];
  pendingItems: ConvexClinicSelectionItem[];
} {
  const data = params.clinicsData ?? [];
  const active: ConvexClinicSelectionItem[] = [];
  const pending: ConvexClinicSelectionItem[] = [];

  for (const item of data) {
    if (params.leavingIds.has(item.id)) {
      pending.push(item);
      continue;
    }

    if (item.status === 'pending') {
      pending.push(item);
    } else {
      active.push(item);
    }
  }

  for (const leavingItem of Object.values(params.leavingInvitations)) {
    if (!pending.some((item) => item.id === leavingItem.id)) {
      pending.push(leavingItem);
    }
  }

  return { activeItems: active, pendingItems: pending };
}

export function toSelectClinicUnifiedItem(
  item: ConvexClinicSelectionItem
): SelectClinicUnifiedListItem {
  return {
    type: item.status === 'pending' ? 'invitation' : 'clinic',
    id: item.id,
    organizationId: item.id,
    name: item.name,
    ownerName: null,
    logo: item.logo,
    role: item.role,
    hasAccess: item.status === 'active' && item.hasAccess
  };
}

export function buildSelectClinicUnifiedList(params: {
  activeItems: ConvexClinicSelectionItem[];
  pendingItems: ConvexClinicSelectionItem[];
}): SelectClinicUnifiedListItem[] {
  return [
    ...params.pendingItems.map(toSelectClinicUnifiedItem),
    ...params.activeItems.map(toSelectClinicUnifiedItem)
  ];
}
