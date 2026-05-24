import { useCallback, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { DentitionMode, VisitResponse } from '@/lib/convex/data/visits';
import { addMinutes } from 'date-fns';
import type { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import {
  DEFAULT_CREATED_VISIT_DURATION_MINUTES,
  generateTempVisitId
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/constants';
import type { PendingChanges } from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import {
  getVisitDentition,
  isProvisionalTreatmentId
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import type { TreatmentCatalogItem } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';

interface UseTeethDiagramTreatmentHandlersOptions {
  patientId: string;
  patientDefaultDentition: DentitionMode;
  selectedVisitId: string | null;
  setSelectedVisitId: Dispatch<SetStateAction<string | null>>;
  visits: VisitResponse[];
  setPendingChanges: Dispatch<SetStateAction<PendingChanges>>;
  treatmentsCatalogMap: Map<string, TreatmentCatalogItem>;
  sessionPriceOverridesByVisitId: Record<string, Record<string, number>>;
  defaultBranchId: string | null;
  defaultDentistId: string | null;
  useVisits: boolean;
  visitsTreatmentPlansPermissions: ReturnType<
    typeof useVisitsTreatmentPlansPermissions
  >;
  visitRenderIdsRef: RefObject<Map<string, string>>;
  removalPreAppliedPatientPriceDeltaRef: RefObject<number>;
}

export function useTeethDiagramTreatmentHandlers(
  options: UseTeethDiagramTreatmentHandlersOptions
) {
  const { t } = useTranslation();

  const addTreatmentToTooth = useCallback(
    (treatmentId: string, toothNumber: number) => {
      if (isProvisionalTreatmentId(treatmentId)) {
        return;
      }

      const tempId = generateTempVisitId();
      const treatment = options.treatmentsCatalogMap.get(treatmentId);
      const treatmentSnapshot = treatment
        ? {
            name: treatment.name,
            color: treatment.color,
            code: treatment.code ?? null,
            price: treatment.price
          }
        : undefined;

      let targetVisitId = options.selectedVisitId;
      let targetVisit: VisitResponse | null =
        options.visits.find((v) => v.id === targetVisitId) ?? null;

      if (!targetVisitId) {
        const draftVisit = options.visits.find(
          (v) =>
            v.status === 'draft' &&
            getVisitDentition(v) === options.patientDefaultDentition
        );
        if (draftVisit) {
          if (
            !options.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
              draftVisit.dentistId
            )
          ) {
            return;
          }
          targetVisitId = draftVisit.id;
          targetVisit = draftVisit;
          options.setSelectedVisitId(draftVisit.id);
        }
      }

      const priceOverride = targetVisitId
        ? (options.sessionPriceOverridesByVisitId[targetVisitId]?.[
            treatmentId
          ] ?? null)
        : null;

      if (!targetVisitId) {
        const branchId = options.defaultBranchId;
        const dentistId = options.defaultDentistId;
        if (!branchId || !dentistId) return;
        if (
          !options.visitsTreatmentPlansPermissions.canCreateEditForDentist(
            dentistId
          )
        )
          return;

        const newVisitTempId = generateTempVisitId();
        options.visitRenderIdsRef.current.set(newVisitTempId, newVisitTempId);
        const now = new Date();
        const scheduledAt = options.useVisits ? now.toISOString() : null;
        const endTime = options.useVisits
          ? addMinutes(
              now,
              DEFAULT_CREATED_VISIT_DURATION_MINUTES
            ).toISOString()
          : null;
        options.setPendingChanges((prev) => ({
          ...prev,
          createVisits: [
            ...prev.createVisits,
            {
              tempId: newVisitTempId,
              data: {
                patientId: options.patientId,
                dentistId,
                branchId,
                treatmentPriceOverrides: {},
                scheduledAt,
                endTime,
                dentition: options.patientDefaultDentition
              }
            }
          ],
          addTreatments: [
            ...prev.addTreatments,
            {
              tempId,
              visitId: newVisitTempId,
              body: { toothNumber, treatmentId, priceOverride },
              treatmentSnapshot
            }
          ]
        }));
        options.setSelectedVisitId(newVisitTempId);

        return;
      }

      if (
        targetVisit &&
        !options.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          targetVisit.dentistId
        )
      ) {
        return;
      }

      const hasExistingAssignment = targetVisit?.toothTreatments.some(
        (tt) => tt.toothNumber === toothNumber && tt.treatmentId === treatmentId
      );
      if (hasExistingAssignment) {
        return;
      }

      options.setPendingChanges((prev) => {
        const hasPendingDuplicate = prev.addTreatments.some(
          (t) =>
            t.visitId === targetVisitId &&
            t.body.toothNumber === toothNumber &&
            t.body.treatmentId === treatmentId
        );

        if (hasPendingDuplicate) {
          return prev;
        }

        return {
          ...prev,
          addTreatments: [
            ...prev.addTreatments,
            {
              tempId,
              visitId: targetVisitId,
              body: { toothNumber, treatmentId, priceOverride },
              treatmentSnapshot
            }
          ]
        };
      });
    },
    [
      options.defaultBranchId,
      options.defaultDentistId,
      options.patientDefaultDentition,
      options.patientId,
      options.selectedVisitId,
      options.sessionPriceOverridesByVisitId,
      options.setPendingChanges,
      options.setSelectedVisitId,
      options.treatmentsCatalogMap,
      options.useVisits,
      options.visitRenderIdsRef,
      options.visits,
      options.visitsTreatmentPlansPermissions
    ]
  );

  const removeToothTreatment = useCallback(
    async (visitId: string, toothTreatmentId: string) => {
      if (toothTreatmentId.startsWith('temp-')) {
        options.setPendingChanges((prev) => ({
          ...prev,
          addTreatments: prev.addTreatments.filter(
            (t) => t.tempId !== toothTreatmentId
          )
        }));

        return;
      }

      const targetVisit = options.visits.find((visit) => visit.id === visitId);
      const targetTreatment = targetVisit?.toothTreatments.find(
        (treatment) => treatment.id === toothTreatmentId
      );

      if (!targetVisit || !targetTreatment) {
        return;
      }

      let queuedRemoval = false;
      options.setPendingChanges((prev) => {
        if (prev.removeTreatmentIds.includes(toothTreatmentId)) {
          return prev;
        }

        queuedRemoval = true;

        return {
          ...prev,
          removeTreatmentIds: [...prev.removeTreatmentIds, toothTreatmentId]
        };
      });

      if (queuedRemoval) {
        const priceDelta = -parseNumeric(targetTreatment.effectivePrice);
        options.removalPreAppliedPatientPriceDeltaRef.current += priceDelta;

        if (targetVisit.invoiceStatus === 'paid') {
          const amount = parseNumeric(targetTreatment.effectivePrice);
          toast.success(
            t('teethDiagram.creditToPatientAccountToast', {
              amount: formatCurrency(amount)
            })
          );
        }
      }
    },
    [
      options.removalPreAppliedPatientPriceDeltaRef,
      options.setPendingChanges,
      options.visits,
      t
    ]
  );

  const updateToothTreatmentPrice = useCallback(
    (_visitId: string, toothTreatmentId: string, newPrice: number | null) => {
      if (toothTreatmentId.startsWith('temp-')) {
        options.setPendingChanges((prev) => ({
          ...prev,
          addTreatments: prev.addTreatments.map((t) =>
            t.tempId === toothTreatmentId
              ? { ...t, body: { ...t.body, priceOverride: newPrice } }
              : t
          )
        }));
      } else {
        options.setPendingChanges((prev) => {
          const existing = prev.updateTreatments.find(
            (u) => u.toothTreatmentId === toothTreatmentId
          );
          if (existing) {
            return {
              ...prev,
              updateTreatments: prev.updateTreatments.map((u) =>
                u.toothTreatmentId === toothTreatmentId
                  ? { ...u, priceOverride: newPrice }
                  : u
              )
            };
          }

          return {
            ...prev,
            updateTreatments: [
              ...prev.updateTreatments,
              { toothTreatmentId, priceOverride: newPrice }
            ]
          };
        });
      }
    },
    [options.setPendingChanges]
  );

  return {
    addTreatmentToTooth,
    removeToothTreatment,
    updateToothTreatmentPrice
  };
}
