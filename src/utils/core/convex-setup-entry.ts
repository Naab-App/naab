import type {
  ActiveClinicSetupItem,
  ClinicSetupSelectionItem
} from '@/api/clinic-setup/types';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';

export type ConvexSetupEntryPath =
  | '/create-clinic'
  | '/select-clinic'
  | '/setup-status';

function toSetupEntryPath(
  clinics: ClinicSetupSelectionItem[]
): Exclude<ConvexSetupEntryPath, '/setup-status'> {
  return clinics.length === 0 ? '/create-clinic' : '/select-clinic';
}

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export async function fetchConvexClinicsForSelection(): Promise<
  ClinicSetupSelectionItem[]
> {
  return await requireConvexClient().query(
    convexApi.clinics.listForSelection,
    {}
  );
}

export async function fetchConvexActiveClinic(): Promise<ActiveClinicSetupItem | null> {
  return await requireConvexClient().query(convexApi.clinics.getActive, {});
}

export async function resolveConvexSetupEntryPath(): Promise<ConvexSetupEntryPath> {
  try {
    const clinics = await fetchConvexClinicsForSelection();

    return toSetupEntryPath(clinics);
  } catch {
    return '/setup-status';
  }
}
