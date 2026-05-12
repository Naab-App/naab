import { clinicFunctions } from '@/lib/convex/client-functions';
import { warmPdfPreviewInfrastructure } from '@/utils/common/pdf-preview';
import {
  fetchCachedImageDataUri,
  getCachedImageDataUri
} from '@/utils/common/remote-assets';

type ActiveClinicSelection = Awaited<
  ReturnType<typeof clinicFunctions.getActiveClinicSelection>
>;

let activeClinicSelection: ActiveClinicSelection | null = null;
let activeClinicSelectionWarmPromise: Promise<ActiveClinicSelection | null> | null =
  null;

export function getCachedPdfActiveClinicSelection(): ActiveClinicSelection | null {
  return activeClinicSelection;
}

export function warmPdfActiveClinicSelection(): Promise<ActiveClinicSelection | null> {
  activeClinicSelectionWarmPromise ??= clinicFunctions
    .getActiveClinicSelection()
    .then((clinic) => {
      activeClinicSelection = clinic ?? null;

      return activeClinicSelection;
    })
    .catch(() => {
      activeClinicSelectionWarmPromise = null;

      return activeClinicSelection;
    });

  return activeClinicSelectionWarmPromise;
}

export function warmPdfClinicLogo(logo: string | null | undefined): void {
  if (!logo) {
    return;
  }

  void fetchCachedImageDataUri(logo, { grayscale: true });
}

export function getCachedPdfClinicLogo(
  logo: string | null | undefined
): string | null {
  return getCachedImageDataUri(logo, { grayscale: true }) ?? null;
}

export function warmPdfPreviewBaseResources(): void {
  warmPdfPreviewInfrastructure();
  void warmPdfActiveClinicSelection().then((clinic) => {
    warmPdfClinicLogo(clinic?.logo);
  });
}
