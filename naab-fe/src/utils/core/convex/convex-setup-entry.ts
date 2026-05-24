import type { ConvexSetupEntryPath } from '@/@types/core/utils/convex-setup-entry';
import { clinicsClient } from '@/lib/convex/clinics-client-functions';

export async function resolveConvexSetupEntryPath(): Promise<
  ConvexSetupEntryPath | '/'
> {
  try {
    const activeClinic = await clinicsClient.getActiveClinicSelection();
    if (activeClinic) {
      return '/';
    }

    const clinics = await clinicsClient.getClinics();
    const activeMemberships = clinics.filter((item) => item.status === 'active');

    if (activeMemberships.length === 1) {
      const onlyClinicId = activeMemberships[0]?.id;
      if (onlyClinicId) {
        const activated = await clinicsClient.setActiveClinic({
          clinicId: onlyClinicId
        });

        return activated.activeClinic ? '/' : '/select-clinic';
      }
    }

    return clinics.length === 0 ? '/create-clinic' : '/select-clinic';
  } catch {
    return '/select-clinic';
  }
}
