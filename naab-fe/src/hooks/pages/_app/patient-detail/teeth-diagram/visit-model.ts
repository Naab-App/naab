import type {
  DentitionMode,
  TreatmentScope,
  VisitResponse,
  VisitStockItemResponse
} from '@/lib/convex/data/visits';
import { mapLegacyInvoiceStatus } from '@naab/shared/billing';
import {
  EMPTY_PENDING,
  areNumberRecordsEqual,
  normalizeVisitPriceOverrides,
  reconcileSyncedChanges
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import type {
  PendingChanges,
  PendingStockItemAdd,
  PendingTreatmentAdd
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import { areArraysEqual } from '@/utils/common/arrays';
import { parseNumeric } from '@/utils/common/currency';
import {
  getToothSetKey,
  normalizeToothNumbers,
  normalizeTreatmentScope
} from '@/utils/common/treatment-scope';

export interface TreatmentCatalogItem {
  id: string;
  name: string;
  color: string;
  price: string;
  code?: string | null;
  scope?: TreatmentScope;
  isActive?: boolean;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type ToothTreatmentMap = Record<
  number,
  { color: string; treatmentIds: string[] }
>;

type VisitToothTreatment = VisitResponse['toothTreatments'][number];

export function getToothTreatmentAssignmentKey(
  toothNumber: number,
  treatmentId: string
): string {
  return `${toothNumber}:${treatmentId}`;
}

export function getToothTreatmentSetAssignmentKey(
  toothNumbers: readonly number[],
  treatmentId: string
): string {
  return `${getToothSetKey(toothNumbers)}:${treatmentId}`;
}

function getServerToothTreatmentAssignmentKey(
  treatment: Pick<
    VisitToothTreatment,
    'toothNumber' | 'toothNumbers' | 'treatmentId'
  >
): string {
  return getToothTreatmentSetAssignmentKey(
    normalizeToothNumbers(treatment.toothNumber, treatment.toothNumbers),
    treatment.treatmentId
  );
}

function getPendingToothTreatmentAssignmentKey(
  body: PendingTreatmentAdd['body']
): string {
  return getToothTreatmentSetAssignmentKey(
    normalizeToothNumbers(body.toothNumber, body.toothNumbers),
    body.treatmentId
  );
}

export function getVisitDentition(visit: {
  dentition?: DentitionMode | null;
}): DentitionMode {
  return visit.dentition ?? 'adult';
}

function parseIsoTimestamp(value?: string | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

export function compareTreatmentCatalogNewestFirst(
  a: TreatmentCatalogItem,
  b: TreatmentCatalogItem
): number {
  const createdDiff =
    parseIsoTimestamp(b.createdAt) - parseIsoTimestamp(a.createdAt);
  if (createdDiff !== 0) return createdDiff;

  const updatedDiff =
    parseIsoTimestamp(b.updatedAt) - parseIsoTimestamp(a.updatedAt);
  if (updatedDiff !== 0) return updatedDiff;

  return a.name.localeCompare(b.name);
}

function compareToothTreatmentAssignmentOrder(
  a: Pick<VisitToothTreatment, 'createdAt' | 'updatedAt'>,
  b: Pick<VisitToothTreatment, 'createdAt' | 'updatedAt'>
): number {
  const createdDiff =
    parseIsoTimestamp(a.createdAt) - parseIsoTimestamp(b.createdAt);
  if (createdDiff !== 0) return createdDiff;

  return parseIsoTimestamp(a.updatedAt) - parseIsoTimestamp(b.updatedAt);
}

function sortToothTreatmentsByAssignmentOrder(
  treatments: VisitToothTreatment[]
): VisitToothTreatment[] {
  return [...treatments].sort(compareToothTreatmentAssignmentOrder);
}

function createPendingToothTreatment(options: {
  pendingTreatment: PendingTreatmentAdd;
  visitId: string;
  treatmentsCatalogMap: Map<string, TreatmentCatalogItem>;
}): VisitToothTreatment {
  const snapshot = options.pendingTreatment.treatmentSnapshot;
  const treatment = options.treatmentsCatalogMap.get(
    options.pendingTreatment.body.treatmentId
  );

  const catalogPrice = parseNumeric(snapshot?.price ?? treatment?.price);
  const priceOverride = options.pendingTreatment.body.priceOverride;
  const effectivePrice =
    priceOverride === null || priceOverride === undefined
      ? catalogPrice
      : parseNumeric(priceOverride);
  const toothNumbers = normalizeToothNumbers(
    options.pendingTreatment.body.toothNumber,
    options.pendingTreatment.body.toothNumbers
  );
  const scope = normalizeTreatmentScope(
    options.pendingTreatment.body.scope ?? snapshot?.scope ?? treatment?.scope
  );

  return {
    id: options.pendingTreatment.tempId,
    visitId: options.visitId,
    toothNumber: toothNumbers[0] ?? options.pendingTreatment.body.toothNumber,
    toothNumbers,
    scope,
    treatmentId: options.pendingTreatment.body.treatmentId,
    treatmentName: snapshot?.name ?? treatment?.name ?? 'Unknown',
    treatmentColor: snapshot?.color ?? treatment?.color ?? '#888888',
    treatmentCode: snapshot?.code ?? treatment?.code ?? null,
    catalogPrice,
    priceOverride: priceOverride ?? null,
    effectivePrice,
    createdAt: options.pendingTreatment.queuedAtIso,
    updatedAt: options.pendingTreatment.queuedAtIso
  };
}

function createPendingStockItem(
  pendingStockItem: PendingStockItemAdd,
  visitId: string
): VisitStockItemResponse {
  const quantity = parseNumeric(pendingStockItem.quantity);

  return {
    id: pendingStockItem.tempId,
    visitId,
    stockItemId: pendingStockItem.stockItemId,
    stockItemName: pendingStockItem.stockItemName,
    stockItemImageUrl: pendingStockItem.stockItemImageUrl,
    quantity,
    createdAt: pendingStockItem.queuedAtIso,
    updatedAt: pendingStockItem.queuedAtIso
  };
}

export function getVisitSortTimestamp(
  visit: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>
): number {
  const source = visit.scheduledAt ?? visit.createdAt;
  const parsed = new Date(source).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

export function pickFallbackVisitWhenCurrentMissing(
  missingVisitId: string,
  visibleVisits: VisitResponse[],
  unfilteredVisits: VisitResponse[]
): string | null {
  const missingMeta = unfilteredVisits.find((v) => v.id === missingVisitId);
  const planId = missingMeta?.treatmentPlanId ?? null;

  if (planId) {
    const samePlanVisible = visibleVisits
      .filter((v) => v.treatmentPlanId === planId)
      .sort((a, b) => getVisitSortTimestamp(a) - getVisitSortTimestamp(b));
    const firstSamePlan = samePlanVisible[0];

    if (firstSamePlan) {
      return firstSamePlan.id;
    }
  }

  const sortedVisible = [...visibleVisits].sort(
    (a, b) => getVisitSortTimestamp(a) - getVisitSortTimestamp(b)
  );

  return sortedVisible[0]?.id ?? null;
}

export function areNumberMapsEqual(
  left: Map<string, number>,
  right: Map<string, number>
): boolean {
  if (left.size !== right.size) {
    return false;
  }

  for (const [key, value] of left) {
    if (right.get(key) !== value) {
      return false;
    }
  }

  return true;
}

export function areToothTreatmentMapsEqual(
  left: ToothTreatmentMap,
  right: ToothTreatmentMap
): boolean {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);

  if (leftKeys.length !== rightKeys.length) {
    return false;
  }

  return leftKeys.every((key) => {
    const leftEntry = left[Number(key)];
    const rightEntry = right[Number(key)];

    if (!leftEntry || !rightEntry) {
      return false;
    }

    return (
      leftEntry.color === rightEntry.color &&
      areArraysEqual(leftEntry.treatmentIds, rightEntry.treatmentIds)
    );
  });
}

function areToothTreatmentsEqual(
  left: VisitToothTreatment[],
  right: VisitToothTreatment[]
): boolean {
  return areArraysEqual(
    left,
    right,
    (leftTreatment, rightTreatment) =>
      leftTreatment.id === rightTreatment.id &&
      leftTreatment.visitId === rightTreatment.visitId &&
      leftTreatment.toothNumber === rightTreatment.toothNumber &&
      areArraysEqual(leftTreatment.toothNumbers, rightTreatment.toothNumbers) &&
      normalizeTreatmentScope(leftTreatment.scope) ===
        normalizeTreatmentScope(rightTreatment.scope) &&
      leftTreatment.treatmentId === rightTreatment.treatmentId &&
      leftTreatment.treatmentName === rightTreatment.treatmentName &&
      leftTreatment.treatmentColor === rightTreatment.treatmentColor &&
      (leftTreatment.treatmentCode ?? null) ===
        (rightTreatment.treatmentCode ?? null) &&
      leftTreatment.catalogPrice === rightTreatment.catalogPrice &&
      (leftTreatment.priceOverride ?? null) ===
        (rightTreatment.priceOverride ?? null) &&
      leftTreatment.effectivePrice === rightTreatment.effectivePrice &&
      leftTreatment.createdAt === rightTreatment.createdAt &&
      leftTreatment.updatedAt === rightTreatment.updatedAt
  );
}

function areVisitStockItemsEqual(
  left: VisitStockItemResponse[],
  right: VisitStockItemResponse[]
): boolean {
  return areArraysEqual(
    left,
    right,
    (leftStockItem, rightStockItem) =>
      leftStockItem.id === rightStockItem.id &&
      leftStockItem.visitId === rightStockItem.visitId &&
      leftStockItem.stockItemId === rightStockItem.stockItemId &&
      leftStockItem.stockItemName === rightStockItem.stockItemName &&
      (leftStockItem.stockItemImageUrl ?? null) ===
        (rightStockItem.stockItemImageUrl ?? null) &&
      leftStockItem.quantity === rightStockItem.quantity &&
      leftStockItem.createdAt === rightStockItem.createdAt &&
      leftStockItem.updatedAt === rightStockItem.updatedAt
  );
}

function areVisitListsEqual(
  left: VisitResponse[],
  right: VisitResponse[]
): boolean {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((visit, index) => areVisitsEqual(visit, right[index]!));
}

function areVisitsEqual(left: VisitResponse, right: VisitResponse): boolean {
  return (
    left.id === right.id &&
    left.patientId === right.patientId &&
    left.patientName === right.patientName &&
    left.dentistId === right.dentistId &&
    left.branchId === right.branchId &&
    (left.treatmentPlanId ?? null) === (right.treatmentPlanId ?? null) &&
    left.organizationId === right.organizationId &&
    (left.title ?? null) === (right.title ?? null) &&
    (left.notes ?? null) === (right.notes ?? null) &&
    left.status === right.status &&
    (left.scheduledAt ?? null) === (right.scheduledAt ?? null) &&
    (left.endTime ?? null) === (right.endTime ?? null) &&
    (left.checkedInAt ?? null) === (right.checkedInAt ?? null) &&
    (left.completedAt ?? null) === (right.completedAt ?? null) &&
    (left.patientArrived ?? false) === (right.patientArrived ?? false) &&
    (left.lateByMinutes ?? null) === (right.lateByMinutes ?? null) &&
    (left.cancellationReason ?? null) === (right.cancellationReason ?? null) &&
    left.totalPrice === right.totalPrice &&
    (left.dentistName ?? null) === (right.dentistName ?? null) &&
    left.isDentistArchived === right.isDentistArchived &&
    (left.invoiceId ?? null) === (right.invoiceId ?? null) &&
    (left.invoiceStatus ?? null) === (right.invoiceStatus ?? null) &&
    parseNumeric(left.invoicePaidAmount) ===
      parseNumeric(right.invoicePaidAmount) &&
    left.createdAt === right.createdAt &&
    left.updatedAt === right.updatedAt &&
    areNumberRecordsEqual(
      left.treatmentPriceOverrides,
      right.treatmentPriceOverrides
    ) &&
    areToothTreatmentsEqual(left.toothTreatments, right.toothTreatments) &&
    areVisitStockItemsEqual(left.stockItems, right.stockItems)
  );
}

interface BuildOptimisticVisitsDentistOption {
  id: string;
  isArchived?: boolean;
  user: {
    name?: string | null;
  };
}

interface BuildOptimisticVisitsOptions {
  serverVisits: VisitResponse[];
  previousVisits: VisitResponse[] | null;
  pendingChanges: PendingChanges;
  savingSnapshot: PendingChanges | null;
  syncCompleted: boolean;
  createdVisitIdsByTempId: ReadonlyMap<string, string>;
  treatmentsCatalogMap: Map<string, TreatmentCatalogItem>;
  dentistOptions: BuildOptimisticVisitsDentistOption[];
  patientDefaultDentition: DentitionMode;
}

function resolveCreatedPendingCreates(
  pendingChanges: PendingChanges,
  createdVisitIdsByTempId: ReadonlyMap<string, string>
): PendingChanges {
  if (createdVisitIdsByTempId.size === 0) {
    return pendingChanges;
  }

  const resolvedCreateVisits = pendingChanges.createVisits.filter((visit) =>
    createdVisitIdsByTempId.has(visit.tempId)
  );

  if (resolvedCreateVisits.length === 0) {
    return pendingChanges;
  }

  return reconcileSyncedChanges(
    pendingChanges,
    {
      ...EMPTY_PENDING,
      createVisits: resolvedCreateVisits
    },
    createdVisitIdsByTempId
  );
}

export function buildOptimisticVisits(
  options: BuildOptimisticVisitsOptions
): VisitResponse[] {
  const previousVisitsById = new Map(
    (options.previousVisits ?? []).map((visit) => [visit.id, visit])
  );
  const patientName =
    options.serverVisits[0]?.patientName ??
    options.previousVisits?.[0]?.patientName ??
    '';
  const pendingChanges = resolveCreatedPendingCreates(
    options.pendingChanges,
    options.createdVisitIdsByTempId
  );
  const savingSnapshot = options.savingSnapshot
    ? resolveCreatedPendingCreates(
        options.savingSnapshot,
        options.createdVisitIdsByTempId
      )
    : null;
  const effectiveChanges =
    options.syncCompleted && savingSnapshot
      ? reconcileSyncedChanges(
          pendingChanges,
          savingSnapshot,
          options.createdVisitIdsByTempId
        )
      : pendingChanges;

  const deletedIds = new Set(effectiveChanges.deleteVisitIds);
  const hiddenServerVisitIds = new Set([
    ...effectiveChanges.createVisits.map((visit) => visit.tempId),
    ...options.createdVisitIdsByTempId.keys()
  ]);
  const removedTreatmentIds = new Set(effectiveChanges.removeTreatmentIds);
  const removedStockItemIds = new Set(effectiveChanges.removeStockItemIds);

  const treatmentUpdatesMap = new Map(
    effectiveChanges.updateTreatments.map((u) => [u.toothTreatmentId, u])
  );
  const stockItemUpdatesMap = new Map(
    effectiveChanges.updateStockItems.map((u) => [u.id, u])
  );
  const visitUpdatesMap = new Map(
    effectiveChanges.updateVisits.map((u) => [u.visitId, u])
  );

  const mergedVisits = options.serverVisits
    .filter((v) => !deletedIds.has(v.id) && !hiddenServerVisitIds.has(v.id))
    .map((visit) => {
      const visitUpdate = visitUpdatesMap.get(visit.id);

      const serverTreatmentKeys = new Set(
        visit.toothTreatments
          .filter((tt) => !removedTreatmentIds.has(tt.id))
          .map((tt) => getServerToothTreatmentAssignmentKey(tt))
      );

      const seenPendingTreatmentKeys = new Set<string>();
      const pendingTreatments = effectiveChanges.addTreatments
        .filter((t) => t.visitId === visit.id)
        .filter((t) => {
          const key = getPendingToothTreatmentAssignmentKey(t.body);

          if (
            serverTreatmentKeys.has(key) ||
            seenPendingTreatmentKeys.has(key)
          ) {
            return false;
          }

          seenPendingTreatmentKeys.add(key);

          return true;
        })
        .map((pendingTreatment) =>
          createPendingToothTreatment({
            pendingTreatment,
            visitId: visit.id,
            treatmentsCatalogMap: options.treatmentsCatalogMap
          })
        );

      const serverStockItemKeys = new Set(
        (visit.stockItems ?? [])
          .filter((si) => !removedStockItemIds.has(si.id))
          .map((si) => si.stockItemId)
      );

      const pendingStockItems = effectiveChanges.addStockItems
        .filter((s) => s.visitId === visit.id)
        .filter((s) => !serverStockItemKeys.has(s.stockItemId))
        .map((pendingStockItem) =>
          createPendingStockItem(pendingStockItem, visit.id)
        );

      const mergedServerTreatments = sortToothTreatmentsByAssignmentOrder(
        visit.toothTreatments
          .filter((tt) => !removedTreatmentIds.has(tt.id))
          .map((tt) => {
            const catalogPrice = parseNumeric(tt.catalogPrice);
            const priceOverride =
              tt.priceOverride === null || tt.priceOverride === undefined
                ? null
                : parseNumeric(tt.priceOverride);
            const update = treatmentUpdatesMap.get(tt.id);
            if (update) {
              const newPrice =
                update.priceOverride === null ||
                update.priceOverride === undefined
                  ? catalogPrice
                  : parseNumeric(update.priceOverride);

              return {
                ...tt,
                catalogPrice,
                priceOverride: update.priceOverride,
                effectivePrice: newPrice
              };
            }

            return {
              ...tt,
              toothNumbers: normalizeToothNumbers(
                tt.toothNumber,
                tt.toothNumbers
              ),
              scope: normalizeTreatmentScope(tt.scope),
              catalogPrice,
              priceOverride,
              effectivePrice: parseNumeric(tt.effectivePrice)
            };
          })
      );

      const mergedTreatments = [
        ...mergedServerTreatments,
        ...pendingTreatments
      ];

      const mergedStockItems = [
        ...(visit.stockItems ?? [])
          .filter((si) => !removedStockItemIds.has(si.id))
          .map((si) => {
            const update = stockItemUpdatesMap.get(si.id);
            if (update) {
              const quantity = parseNumeric(update.quantity);

              return {
                ...si,
                quantity
              };
            }

            return {
              ...si,
              quantity: parseNumeric(si.quantity)
            };
          }),
        ...pendingStockItems
      ];

      const treatmentsTotal = mergedTreatments.reduce(
        (sum, tt) => sum + parseNumeric(tt.effectivePrice),
        0
      );
      const invoicePaidAmount = parseNumeric(visit.invoicePaidAmount ?? 0) ?? 0;
      const invoiceStatus = visit.invoiceId
        ? (mapLegacyInvoiceStatus({
            totalAmount: treatmentsTotal,
            paidAmount: invoicePaidAmount
          }) ?? visit.invoiceStatus)
        : visit.invoiceStatus;
      const mergedTreatmentPriceOverrides = {
        ...normalizeVisitPriceOverrides(visit.treatmentPriceOverrides),
        ...normalizeVisitPriceOverrides(
          visitUpdate?.data.treatmentPriceOverrides
        )
      };

      const visitUpdateData = visitUpdate?.data;
      const visitUpdatePatientArrived =
        visitUpdateData?.patientArrived ??
        (visitUpdateData?.patientArrivedAt === undefined
          ? undefined
          : visitUpdateData.patientArrivedAt !== null);

      const nextVisit: VisitResponse = {
        ...visit,
        ...(visitUpdateData ?? {}),
        patientArrived: visitUpdatePatientArrived ?? visit.patientArrived,
        patientArrivedAt: null,
        treatmentPriceOverrides: mergedTreatmentPriceOverrides,
        toothTreatments: mergedTreatments,
        stockItems: mergedStockItems,
        totalPrice: treatmentsTotal,
        invoiceStatus
      };

      const previousVisit = previousVisitsById.get(nextVisit.id);

      if (previousVisit && areVisitsEqual(previousVisit, nextVisit)) {
        return previousVisit;
      }

      return nextVisit;
    });

  const newVisits = effectiveChanges.createVisits.map((pv) => {
    const seenPendingTreatmentKeys = new Set<string>();
    const pendingTreatments = effectiveChanges.addTreatments
      .filter((t) => t.visitId === pv.tempId)
      .filter((t) => {
        const key = getPendingToothTreatmentAssignmentKey(t.body);

        if (seenPendingTreatmentKeys.has(key)) {
          return false;
        }

        seenPendingTreatmentKeys.add(key);

        return true;
      })
      .map((pendingTreatment) =>
        createPendingToothTreatment({
          pendingTreatment,
          visitId: pv.tempId,
          treatmentsCatalogMap: options.treatmentsCatalogMap
        })
      );

    const pendingStockItems = effectiveChanges.addStockItems
      .filter((s) => s.visitId === pv.tempId)
      .map((pendingStockItem) =>
        createPendingStockItem(pendingStockItem, pv.tempId)
      );

    const treatmentsTotal = pendingTreatments.reduce(
      (sum, tt) => sum + parseNumeric(tt.effectivePrice),
      0
    );

    const dentist = options.dentistOptions.find(
      (d) => d.id === pv.data.dentistId
    );

    const nextVisit = {
      id: pv.tempId,
      patientId: pv.data.patientId,
      patientName,
      dentistId: pv.data.dentistId,
      branchId: pv.data.branchId,
      treatmentPlanId: pv.data.treatmentPlanId ?? null,
      organizationId: '',
      title: pv.data.title ?? null,
      notes: pv.data.notes ?? null,
      treatmentPriceOverrides: normalizeVisitPriceOverrides(
        pv.data.treatmentPriceOverrides
      ),
      dentition: pv.data.dentition ?? options.patientDefaultDentition,
      status: pv.data.scheduledAt ? ('scheduled' as const) : ('draft' as const),
      scheduledAt: pv.data.scheduledAt ?? null,
      endTime: pv.data.endTime ?? null,
      checkedInAt: null,
      completedAt: null,
      patientArrived: false,
      patientArrivedAt: null,
      lateByMinutes: null,
      cancellationReason: null,
      totalPrice: treatmentsTotal,
      dentistName: dentist?.user.name ?? null,
      isDentistArchived: dentist?.isArchived === true,
      toothTreatments: pendingTreatments,
      stockItems: pendingStockItems,
      invoiceId: null,
      invoiceStatus: null,
      invoicePaidAmount: null,
      createdAt: pv.queuedAtIso,
      updatedAt: pv.queuedAtIso
    };

    const previousVisit = previousVisitsById.get(nextVisit.id);

    if (previousVisit && areVisitsEqual(previousVisit, nextVisit)) {
      return previousVisit;
    }

    return nextVisit;
  });

  const nextVisits = [...mergedVisits, ...newVisits] as VisitResponse[];
  const previousVisits = options.previousVisits;

  if (previousVisits && areVisitListsEqual(previousVisits, nextVisits)) {
    return previousVisits;
  }

  return nextVisits;
}
