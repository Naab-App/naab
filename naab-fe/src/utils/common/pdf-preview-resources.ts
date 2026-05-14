import { clinicsClient } from '@/lib/convex/clinics-client-functions';
import {
  fetchCachedImageDataUri,
  getCachedImageDataUri
} from '@/utils/common/remote-assets';

type ActiveClinicSelection = Awaited<
  ReturnType<typeof clinicsClient.getActiveClinicSelection>
>;

let activeClinicSelection: ActiveClinicSelection | null = null;
let activeClinicSelectionPromise: Promise<ActiveClinicSelection | null> | null =
  null;

export function getCachedPdfActiveClinicSelection(): ActiveClinicSelection | null {
  return activeClinicSelection;
}

export function loadPdfActiveClinicSelection(): Promise<ActiveClinicSelection | null> {
  activeClinicSelectionPromise ??= clinicsClient
    .getActiveClinicSelection()
    .then((clinic) => {
      activeClinicSelection = clinic ?? null;

      return activeClinicSelection;
    })
    .catch(() => {
      activeClinicSelectionPromise = null;

      return activeClinicSelection;
    });

  return activeClinicSelectionPromise;
}

export async function loadPdfClinicLogo(
  logo: string | null | undefined
): Promise<string | null> {
  if (!logo) {
    return null;
  }

  try {
    return await fetchCachedImageDataUri(logo, { grayscale: true });
  } catch {
    return getCachedImageDataUri(logo, { grayscale: true }) ?? null;
  }
}

export function getCachedPdfClinicLogo(
  logo: string | null | undefined
): string | null {
  return getCachedImageDataUri(logo, { grayscale: true }) ?? null;
}
