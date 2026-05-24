import type { VisitResponse } from '@/lib/convex/data/visits';
import { areNumberMapsEqual } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';

interface BuildSessionPriceOverridesOptions {
  selectedVisit: VisitResponse | null;
  sessionPriceOverridesByVisitId: Record<string, Record<string, number>>;
  previousOverrides: Map<string, number> | null;
}

export function buildSessionPriceOverrides(
  options: BuildSessionPriceOverridesOptions
): Map<string, number> {
  if (!options.selectedVisit) {
    const nextPriceOverrides = new Map<string, number>();

    if (
      options.previousOverrides &&
      areNumberMapsEqual(options.previousOverrides, nextPriceOverrides)
    ) {
      return options.previousOverrides;
    }

    return nextPriceOverrides;
  }

  const nextPriceOverrides = new Map(
    Object.entries(
      options.sessionPriceOverridesByVisitId[options.selectedVisit.id] ?? {}
    )
  );

  if (
    options.previousOverrides &&
    areNumberMapsEqual(options.previousOverrides, nextPriceOverrides)
  ) {
    return options.previousOverrides;
  }

  return nextPriceOverrides;
}
