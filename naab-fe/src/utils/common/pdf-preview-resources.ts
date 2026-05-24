import { clinicsClient } from '@/lib/convex/clinics-client-functions';
import { fetchCachedImageDataUri } from '@/utils/common/remote-assets';

type ActiveClinicSelection = Awaited<
  ReturnType<typeof clinicsClient.getActiveClinicSelection>
>;

let activeClinicSelection: ActiveClinicSelection | null = null;
let activeClinicSelectionPromise: Promise<ActiveClinicSelection | null> | null =
  null;

export function getCachedPdfActiveClinicSelection(): ActiveClinicSelection | null {
  return activeClinicSelection;
}

export function invalidatePdfPreviewResources(): void {
  activeClinicSelection = null;
  activeClinicSelectionPromise = null;
}

export function loadPdfActiveClinicSelection(): Promise<ActiveClinicSelection | null> {
  activeClinicSelectionPromise ??= clinicsClient
    .getActiveClinicSelection()
    .then((clinic) => (activeClinicSelection = clinic ?? null))
    .catch(() => {
      activeClinicSelectionPromise = null;

      return activeClinicSelection;
    });

  return activeClinicSelectionPromise;
}

export function loadPdfClinicLogo(
  logo: string | null | undefined
): Promise<string | null> {
  return logo
    ? fetchCachedImageDataUri(logo, { grayscale: true })
    : Promise.resolve(null);
}
