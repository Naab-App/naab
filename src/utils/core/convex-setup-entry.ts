import type { ConvexSetupEntryPath } from '@/@types/core/utils/convex-setup-entry';
import {
  type ConvexClinicSelectionItem,
  api as convexApi
} from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';

export type { ConvexSetupEntryPath } from '@/@types/core/utils/convex-setup-entry';

function clinicsWithActiveMembership(
  clinics: ConvexClinicSelectionItem[]
): ConvexClinicSelectionItem[] {
  return clinics.filter((item) => item.status === 'active');
}

function toSetupEntryPath(
  clinics: ConvexClinicSelectionItem[]
): ConvexSetupEntryPath {
  return clinics.length === 0 ? '/create-clinic' : '/select-clinic';
}

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export async function fetchConvexClinicsForSelection(): Promise<
  ConvexClinicSelectionItem[]
> {
  return await requireConvexClient().query(
    convexApi.clinics.listForSelection,
    {}
  );
}

export async function resolveConvexSetupEntryPath(): Promise<
  ConvexSetupEntryPath | '/dashboard'
> {
  try {
    const activeClinic = await requireConvexClient().query(
      convexApi.clinics.getActive,
      {}
    );
    if (activeClinic) {
      return '/dashboard';
    }

    const clinics = await fetchConvexClinicsForSelection();
    const activeMemberships = clinicsWithActiveMembership(clinics);

    if (activeMemberships.length === 1) {
      const onlyClinicId = activeMemberships[0]?.id;
      if (onlyClinicId) {
        await requireConvexClient().mutation(convexApi.clinics.setActive, {
          clinicId: onlyClinicId
        });

        return '/dashboard';
      }
    }

    return toSetupEntryPath(clinics);
  } catch {
    return '/select-clinic';
  }
}
