import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type ClinicAiCreditsSnapshotResponse = FunctionReturnType<
  typeof api.clinicAiCredits.adminGetClinicAiCredits
>;

export type ClinicAiUsageLedgerResponse = FunctionReturnType<
  typeof api.clinicAiCredits.adminListClinicAiUsageLedger
>;

export type GetClinicAiCreditsAdminRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.clinicAiCredits.adminGetClinicAiCredits>
>;

export type ListClinicAiUsageLedgerAdminRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.clinicAiCredits.adminListClinicAiUsageLedger>
>;

export type SetClinicAiCreditAllowanceOverrideRequest = UnbrandConvexIds<
  FunctionArgs<
    typeof api.clinicAiCredits.adminSetClinicAiCreditAllowanceOverride
  >
>;

export type SetClinicAiCreditAllowanceOverrideResponse = FunctionReturnType<
  typeof api.clinicAiCredits.adminSetClinicAiCreditAllowanceOverride
>;

export interface ClinicAiCreditsQueryOptions {
  enabled?: boolean;
}
