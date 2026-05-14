import type { ConvexSetupEntryPath } from '@/@types/core/utils/convex-setup-entry';
import { clinicsClient } from '@/lib/convex/clinics-client-functions';
import type { ClinicSelectionItem } from '@/lib/convex/data/clinics';

export type { ConvexSetupEntryPath } from '@/@types/core/utils/convex-setup-entry';

function clinicsWithActiveMembership(
  clinics: ClinicSelectionItem[]
): ClinicSelectionItem[] {
  return clinics.filter((item) => item.status === 'active');
}

function toSetupEntryPath(
  clinics: ClinicSelectionItem[]
): ConvexSetupEntryPath {
  return clinics.length === 0 ? '/create-clinic' : '/select-clinic';
}

export async function fetchConvexClinicsForSelection(): Promise<
  ClinicSelectionItem[]
> {
  return await clinicsClient.getClinics();
}

export async function resolveConvexSetupEntryPath(): Promise<
  ConvexSetupEntryPath | '/'
> {
  try {
    const activeClinic = await clinicsClient.getActiveClinicSelection();
    if (activeClinic) {
      return '/';
    }

    const clinics = await fetchConvexClinicsForSelection();
    const activeMemberships = clinicsWithActiveMembership(clinics);

    if (activeMemberships.length === 1) {
      const onlyClinicId = activeMemberships[0]?.id;
      if (onlyClinicId) {
        const activated = await clinicsClient.setActiveClinic({
          clinicId: onlyClinicId
        });

        return activated.activeClinic ? '/' : '/select-clinic';
      }
    }

    return toSetupEntryPath(clinics);
  } catch {
    return '/select-clinic';
  }
}
