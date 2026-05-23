import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import type { BranchCollectionResponse } from '@/lib/convex/data/branches';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';

type BranchCountClinic = Pick<
  NonNullable<ActiveClinicResponse>,
  'branchesCount'
>;

export function resolveClinicBranchCount(
  activeClinic: BranchCountClinic | null | undefined,
  branches: BranchCollectionResponse | undefined
) {
  return typeof activeClinic?.branchesCount === 'number'
    ? activeClinic.branchesCount
    : (branches?.length ?? 0);
}

export function shouldLoadClinicBranchCollection(
  activeClinic: ActiveClinicResponse | null | undefined
) {
  return !!activeClinic?.id && typeof activeClinic.branchesCount !== 'number';
}

export const CLINIC_SWITCHER_ICON_TRANSITION = {
  duration: 0.3,
  ease: [0.4, 0, 0.2, 1] as const
};
