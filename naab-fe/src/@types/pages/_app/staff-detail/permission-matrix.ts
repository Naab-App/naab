import type { StaffPermissionGroup } from '@/lib/convex/data/staff';

export interface PermissionSection {
  id: string | null;
  titleAction: string | null;
  actions: string[];
}

export interface PermissionRowModel {
  group: StaffPermissionGroup;
  sections: PermissionSection[];
  signature: string;
  isStandardAccessGroup: boolean;
  hasViewAllGroup: boolean;
  sourceIndex: number;
}
