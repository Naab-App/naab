import type { DentitionMode, VisitResponse } from '@/lib/convex/data/visits';
import {
  areToothTreatmentMapsEqual,
  getVisitDentition,
  getVisitSortTimestamp
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import type { ToothTreatmentMap } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';

interface BuildToothTreatmentMapOptions {
  activeDentition: DentitionMode;
  selectedVisit: VisitResponse | null;
  visits: VisitResponse[];
  previousMap: ToothTreatmentMap | null;
}

export function buildToothTreatmentMap(
  options: BuildToothTreatmentMapOptions
): ToothTreatmentMap {
  const map: ToothTreatmentMap = {};

  if (options.selectedVisit) {
    for (const tt of options.selectedVisit.toothTreatments) {
      if (!map[tt.toothNumber]) {
        map[tt.toothNumber] = { color: tt.treatmentColor, treatmentIds: [] };
      }
      map[tt.toothNumber].treatmentIds.push(tt.treatmentId);
      map[tt.toothNumber].color = tt.treatmentColor;
    }
  } else {
    const sortedVisits = [...options.visits].sort((a, b) => {
      return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
    });

    for (const visit of sortedVisits) {
      if (getVisitDentition(visit) !== options.activeDentition) {
        continue;
      }
      for (const tt of visit.toothTreatments) {
        if (!map[tt.toothNumber]) {
          map[tt.toothNumber] = {
            color: tt.treatmentColor,
            treatmentIds: []
          };
        }
        map[tt.toothNumber].treatmentIds.push(tt.treatmentId);
        map[tt.toothNumber].color = tt.treatmentColor;
      }
    }
  }

  if (
    options.previousMap &&
    areToothTreatmentMapsEqual(options.previousMap, map)
  ) {
    return options.previousMap;
  }

  return map;
}
