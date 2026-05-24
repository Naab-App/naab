import {
  useCallback,
  useEffect,
  type Dispatch,
  type RefObject,
  type SetStateAction
} from 'react';
import type {
  CreateVisitRequest,
  DentitionMode,
  UpdateVisitRequest,
  VisitResponse
} from '@/lib/convex/data/visits';
import { addMinutes } from 'date-fns';
import type { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import {
  DEFAULT_CREATED_VISIT_DURATION_MINUTES,
  generateTempVisitId
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/constants';
import type { PendingChanges } from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import { getVisitSortTimestamp } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';

interface UseTeethDiagramVisitHandlersOptions {
  patientId: string;
  patientDefaultDentition: DentitionMode;
  selectedVisitId: string | null;
  setSelectedVisitId: Dispatch<SetStateAction<string | null>>;
  setSelectedToothNumber: Dispatch<SetStateAction<number | null>>;
  visits: VisitResponse[];
  setPendingChanges: Dispatch<SetStateAction<PendingChanges>>;
  setSessionPriceOverridesByVisitId: Dispatch<
    SetStateAction<Record<string, Record<string, number>>>
  >;
  defaultBranchId: string | null;
  defaultDentistId: string | null;
  useVisits: boolean;
  visitsTreatmentPlansPermissions: ReturnType<
    typeof useVisitsTreatmentPlansPermissions
  >;
  tempIdMapRef: RefObject<Map<string, string>>;
  visitRenderIdsRef: RefObject<Map<string, string>>;
  savingSnapshotRef: RefObject<PendingChanges | null>;
  getVisitIdResolution: (tempId: string) => {
    promise: Promise<string | null>;
    resolve: (visitId: string | null) => void;
  };
  settleVisitIdResolution: (tempId: string, visitId: string | null) => void;
}

export function useTeethDiagramVisitHandlers(
  options: UseTeethDiagramVisitHandlersOptions
) {
  const consumePendingAddVisit = usePendingAddVisitStore(
    (state) => state.consumePending
  );

  const selectVisit = useCallback((visitId: string | null) => {
    const resolvedVisitId = visitId?.startsWith('temp-')
      ? (options.tempIdMapRef.current.get(visitId) ?? visitId)
      : visitId;

    options.setSelectedVisitId(resolvedVisitId);
    options.setSelectedToothNumber(null);
  }, [
    options.setSelectedToothNumber,
    options.setSelectedVisitId,
    options.tempIdMapRef
  ]);

  const applyVisitUpdate = useCallback(
    (visitId: string, body: Partial<UpdateVisitRequest>) => {
      if (visitId.startsWith('temp-')) {
        options.setPendingChanges((prev) => ({
          ...prev,
          createVisits: prev.createVisits.map((cv) =>
            cv.tempId === visitId
              ? {
                  ...cv,
                  data: {
                    ...cv.data,
                    ...body,
                    status:
                      body.status === 'draft' || body.status === 'scheduled'
                        ? body.status
                        : cv.data.status
                  } as CreateVisitRequest
                }
              : cv
          )
        }));
      } else {
        options.setPendingChanges((prev) => {
          const existing = prev.updateVisits.find((u) => u.visitId === visitId);
          if (existing) {
            return {
              ...prev,
              updateVisits: prev.updateVisits.map((u) =>
                u.visitId === visitId
                  ? { ...u, data: { ...u.data, ...body } }
                  : u
              )
            };
          }

          return {
            ...prev,
            updateVisits: [...prev.updateVisits, { visitId, data: body }]
          };
        });
      }
    },
    [options.setPendingChanges]
  );

  const updateVisit = useCallback(
    (visitId: string, body: Partial<UpdateVisitRequest>) => {
      const visitRow = options.visits.find((v) => v.id === visitId);
      if (visitRow) {
        if (
          !options.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
            visitRow.dentistId
          )
        ) {
          return;
        }

        const nextDentistId =
          typeof body.dentistId === 'string'
            ? body.dentistId
            : visitRow.dentistId;

        if (
          body.dentistId !== undefined &&
          body.dentistId !== visitRow.dentistId
        ) {
          if (!options.visitsTreatmentPlansPermissions.canChangeAssignedDentist) {
            return;
          }

          if (
            !options.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
              nextDentistId
            )
          ) {
            return;
          }
        }
      }

      applyVisitUpdate(visitId, body);
    },
    [applyVisitUpdate, options.visits, options.visitsTreatmentPlansPermissions]
  );

  const deleteVisit = useCallback(
    (visitId: string) => {
      const visitRow = options.visits.find((v) => v.id === visitId);
      if (
        visitRow &&
        !options.visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
          visitRow.dentistId
        )
      ) {
        return;
      }

      if (options.selectedVisitId === visitId) {
        const sortedVisits = [...options.visits].sort((a, b) => {
          return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
        });
        const currentIndex = sortedVisits.findIndex((v) => v.id === visitId);
        const remainingVisits = sortedVisits.filter((v) => v.id !== visitId);

        if (remainingVisits.length > 0) {
          const newIndex = Math.min(currentIndex, remainingVisits.length - 1);
          const previousIndex = Math.max(0, newIndex - 1);
          const nextVisit =
            currentIndex > 0
              ? remainingVisits[previousIndex]
              : remainingVisits[0];
          options.setSelectedVisitId(nextVisit?.id ?? null);
        } else {
          options.setSelectedVisitId(null);
        }
      }

      if (visitId.startsWith('temp-')) {
        const wasCreateAlreadySent =
          options.savingSnapshotRef.current?.createVisits.some(
            (cv) => cv.tempId === visitId
          ) === true;

        if (!wasCreateAlreadySent) {
          options.settleVisitIdResolution(visitId, null);
        }

        options.setPendingChanges((prev) => ({
          ...prev,
          createVisits: prev.createVisits.filter((cv) => cv.tempId !== visitId),
          addTreatments: prev.addTreatments.filter(
            (t) => t.visitId !== visitId
          ),
          addStockItems: prev.addStockItems.filter(
            (s) => s.visitId !== visitId
          ),
          deleteVisitIds:
            wasCreateAlreadySent && !prev.deleteVisitIds.includes(visitId)
              ? [...prev.deleteVisitIds, visitId]
              : prev.deleteVisitIds
        }));
      } else {
        options.setPendingChanges((prev) => ({
          ...prev,
          deleteVisitIds: [...prev.deleteVisitIds, visitId],
          updateVisits: prev.updateVisits.filter((u) => u.visitId !== visitId)
        }));
      }
      options.setSessionPriceOverridesByVisitId((prev) => {
        if (!Object.prototype.hasOwnProperty.call(prev, visitId)) {
          return prev;
        }

        const next = { ...prev };
        delete next[visitId];

        return next;
      });
    },
    [
      options.selectedVisitId,
      options.setPendingChanges,
      options.setSelectedVisitId,
      options.setSessionPriceOverridesByVisitId,
      options.settleVisitIdResolution,
      options.savingSnapshotRef,
      options.visits,
      options.visitsTreatmentPlansPermissions
    ]
  );

  const createVisit = useCallback(
    (createOptions?: { treatmentPlanId?: string | null }) => {
      const branchId = options.defaultBranchId;
      const dentistId = options.defaultDentistId;
      if (!branchId || !dentistId) return;
      if (
        !options.visitsTreatmentPlansPermissions.canView ||
        !options.visitsTreatmentPlansPermissions.canCreateEditForDentist(
          dentistId
        )
      )
        return;

      const tempId = generateTempVisitId();
      options.visitRenderIdsRef.current.set(tempId, tempId);
      const visitIdResolution = options.getVisitIdResolution(tempId);

      let scheduledAt: string | null = null;
      let endTime: string | null = null;

      if (options.useVisits) {
        const now = new Date();
        scheduledAt = now.toISOString();
        endTime = addMinutes(
          now,
          DEFAULT_CREATED_VISIT_DURATION_MINUTES
        ).toISOString();
      }

      options.setPendingChanges((prev) => ({
        ...prev,
        createVisits: [
          ...prev.createVisits,
          {
            tempId,
            data: {
              patientId: options.patientId,
              dentistId,
              branchId,
              treatmentPlanId: createOptions?.treatmentPlanId ?? null,
              treatmentPriceOverrides: {},
              scheduledAt,
              endTime,
              dentition: options.patientDefaultDentition
            }
          }
        ]
      }));
      options.setSelectedVisitId(tempId);

      return {
        tempId,
        scheduledAt,
        endTime,
        visitIdPromise: visitIdResolution.promise
      };
    },
    [
      options.defaultBranchId,
      options.defaultDentistId,
      options.getVisitIdResolution,
      options.patientDefaultDentition,
      options.patientId,
      options.setPendingChanges,
      options.setSelectedVisitId,
      options.useVisits,
      options.visitRenderIdsRef,
      options.visitsTreatmentPlansPermissions
    ]
  );

  useEffect(() => {
    if (!options.defaultBranchId || !options.defaultDentistId) return;
    if (consumePendingAddVisit(options.patientId)) {
      createVisit();
    }
  }, [
    consumePendingAddVisit,
    createVisit,
    options.defaultBranchId,
    options.defaultDentistId,
    options.patientId
  ]);

  return {
    selectVisit,
    createVisit,
    updateVisit,
    deleteVisit
  };
}
