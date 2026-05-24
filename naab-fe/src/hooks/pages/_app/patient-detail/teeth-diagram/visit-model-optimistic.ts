import type {
  DentitionMode,
  VisitResponse,
  VisitStockItemResponse
} from '@/lib/convex/data/visits';
import { mapLegacyInvoiceStatus } from '@naab/shared/billing';
import {
  areNumberRecordsEqual,
  normalizeVisitPriceOverrides,
  reconcileSyncedChanges
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import type {
  PendingChanges,
  PendingStockItemAdd,
  PendingTreatmentAdd
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import {
  getToothTreatmentAssignmentKey,
  type TreatmentCatalogItem
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import { areArraysEqual } from '@/utils/common/arrays';
import { parseNumeric } from '@/utils/common/currency';

type VisitToothTreatment = VisitResponse['toothTreatments'][number];
type PendingVisitCreate = PendingChanges['createVisits'][number];
type PendingTreatmentUpdate = PendingChanges['updateTreatments'][number];
type PendingStockItemUpdate = PendingChanges['updateStockItems'][number];
type PendingVisitUpdate = PendingChanges['updateVisits'][number];

function parseIsoTimestamp(value?: string | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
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

function resolveTreatmentEffectivePrice(
  catalogPrice: number,
  priceOverride: number | null | undefined
): number {
  if (priceOverride === null || priceOverride === undefined) {
    return catalogPrice;
  }

  return parseNumeric(priceOverride);
}

function normalizeStoredPriceOverride(
  priceOverride: VisitToothTreatment['priceOverride']
): number | null {
  if (priceOverride === null || priceOverride === undefined) {
    return null;
  }

  return parseNumeric(priceOverride);
}

function mergeServerToothTreatment(
  treatment: VisitToothTreatment,
  update: PendingTreatmentUpdate | undefined
): VisitToothTreatment {
  const catalogPrice = parseNumeric(treatment.catalogPrice);
  const priceOverride = normalizeStoredPriceOverride(treatment.priceOverride);

  if (!update) {
    return {
      ...treatment,
      catalogPrice,
      priceOverride,
      effectivePrice: parseNumeric(treatment.effectivePrice)
    };
  }

  return {
    ...treatment,
    catalogPrice,
    priceOverride: update.priceOverride,
    effectivePrice: resolveTreatmentEffectivePrice(
      catalogPrice,
      update.priceOverride
    )
  };
}

function mergeServerStockItem(
  stockItem: VisitStockItemResponse,
  update: PendingStockItemUpdate | undefined
): VisitStockItemResponse {
  if (!update) {
    return {
      ...stockItem,
      quantity: parseNumeric(stockItem.quantity)
    };
  }

  return {
    ...stockItem,
    quantity: parseNumeric(update.quantity)
  };
}

function createPendingToothTreatment(options: {
  pendingTreatment: PendingTreatmentAdd;
  visitId: string;
  treatmentsCatalogMap: Map<string, TreatmentCatalogItem>;
  nowIso: string;
}): VisitToothTreatment {
  const snapshot = options.pendingTreatment.treatmentSnapshot;
  const treatment = options.treatmentsCatalogMap.get(
    options.pendingTreatment.body.treatmentId
  );

  const catalogPrice = parseNumeric(snapshot?.price ?? treatment?.price);
  const priceOverride = options.pendingTreatment.body.priceOverride;

  return {
    id: options.pendingTreatment.tempId,
    visitId: options.visitId,
    toothNumber: options.pendingTreatment.body.toothNumber,
    treatmentId: options.pendingTreatment.body.treatmentId,
    treatmentName: snapshot?.name ?? treatment?.name ?? 'Unknown',
    treatmentColor: snapshot?.color ?? treatment?.color ?? '#888888',
    treatmentCode: snapshot?.code ?? treatment?.code ?? null,
    catalogPrice,
    priceOverride: priceOverride ?? null,
    effectivePrice: resolveTreatmentEffectivePrice(catalogPrice, priceOverride),
    createdAt: options.nowIso,
    updatedAt: options.nowIso
  };
}

function createPendingStockItem(
  pendingStockItem: PendingStockItemAdd,
  visitId: string,
  nowIso: string
): VisitStockItemResponse {
  const quantity = parseNumeric(pendingStockItem.quantity);

  return {
    id: pendingStockItem.tempId,
    visitId,
    stockItemId: pendingStockItem.stockItemId,
    stockItemName: pendingStockItem.stockItemName,
    stockItemImageUrl: pendingStockItem.stockItemImageUrl,
    quantity,
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function materializePendingTreatmentsForVisit(options: {
  pendingTreatments: PendingTreatmentAdd[];
  visitId: string;
  treatmentsCatalogMap: Map<string, TreatmentCatalogItem>;
  nowIso: string;
  excludeAssignmentKeys?: Set<string>;
}): VisitToothTreatment[] {
  const seenAssignmentKeys = new Set<string>();
  const uniquePendingTreatments: PendingTreatmentAdd[] = [];

  for (const pendingTreatment of options.pendingTreatments) {
    if (pendingTreatment.visitId !== options.visitId) {
      continue;
    }

    const assignmentKey = getToothTreatmentAssignmentKey(
      pendingTreatment.body.toothNumber,
      pendingTreatment.body.treatmentId
    );

    if (
      options.excludeAssignmentKeys?.has(assignmentKey) ||
      seenAssignmentKeys.has(assignmentKey)
    ) {
      continue;
    }

    seenAssignmentKeys.add(assignmentKey);
    uniquePendingTreatments.push(pendingTreatment);
  }

  return uniquePendingTreatments.map((pendingTreatment) =>
    createPendingToothTreatment({
      pendingTreatment,
      visitId: options.visitId,
      treatmentsCatalogMap: options.treatmentsCatalogMap,
      nowIso: options.nowIso
    })
  );
}

function materializePendingStockItemsForVisit(options: {
  pendingStockItems: PendingStockItemAdd[];
  visitId: string;
  nowIso: string;
  excludeStockItemIds?: Set<string>;
}): VisitStockItemResponse[] {
  return options.pendingStockItems
    .filter((pendingStockItem) => pendingStockItem.visitId === options.visitId)
    .filter(
      (pendingStockItem) =>
        !options.excludeStockItemIds?.has(pendingStockItem.stockItemId)
    )
    .map((pendingStockItem) =>
      createPendingStockItem(
        pendingStockItem,
        options.visitId,
        options.nowIso
      )
    );
}

function sumTreatmentEffectivePrices(treatments: VisitToothTreatment[]): number {
  return treatments.reduce(
    (sum, treatment) => sum + parseNumeric(treatment.effectivePrice),
    0
  );
}

function resolveOptimisticPatientArrived(
  visitUpdate: PendingVisitUpdate | undefined,
  currentPatientArrived: boolean
): boolean {
  const visitUpdateData = visitUpdate?.data;
  const visitUpdatePatientArrived =
    visitUpdateData?.patientArrived ??
    (visitUpdateData?.patientArrivedAt === undefined
      ? undefined
      : visitUpdateData.patientArrivedAt !== null);

  return visitUpdatePatientArrived ?? currentPatientArrived;
}

function resolveOptimisticInvoiceStatus(
  visit: VisitResponse,
  treatmentsTotal: number
): VisitResponse['invoiceStatus'] {
  const invoicePaidAmount = parseNumeric(visit.invoicePaidAmount ?? 0) ?? 0;

  if (!visit.invoiceId) {
    return visit.invoiceStatus;
  }

  return (
    mapLegacyInvoiceStatus({
      totalAmount: treatmentsTotal,
      paidAmount: invoicePaidAmount
    }) ?? visit.invoiceStatus
  );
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

function reusePreviousVisitIfEqual(
  previousVisitsById: Map<string, VisitResponse>,
  nextVisit: VisitResponse
): VisitResponse {
  const previousVisit = previousVisitsById.get(nextVisit.id);

  if (previousVisit && areVisitsEqual(previousVisit, nextVisit)) {
    return previousVisit;
  }

  return nextVisit;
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
  nowIso?: () => string;
}

interface MergeExistingServerVisitOptions {
  visit: VisitResponse;
  visitUpdate: PendingVisitUpdate | undefined;
  effectiveChanges: PendingChanges;
  removedTreatmentIds: Set<string>;
  removedStockItemIds: Set<string>;
  treatmentUpdatesMap: Map<string, PendingTreatmentUpdate>;
  stockItemUpdatesMap: Map<string, PendingStockItemUpdate>;
  treatmentsCatalogMap: Map<string, TreatmentCatalogItem>;
  previousVisitsById: Map<string, VisitResponse>;
  getNowIso: () => string;
}

function mergeExistingServerVisit(
  options: MergeExistingServerVisitOptions
): VisitResponse {
  const nowIso = options.getNowIso();
  const serverTreatmentAssignmentKeys = new Set(
    options.visit.toothTreatments
      .filter((treatment) => !options.removedTreatmentIds.has(treatment.id))
      .map((treatment) =>
        getToothTreatmentAssignmentKey(
          treatment.toothNumber,
          treatment.treatmentId
        )
      )
  );
  const pendingTreatments = materializePendingTreatmentsForVisit({
    pendingTreatments: options.effectiveChanges.addTreatments,
    visitId: options.visit.id,
    treatmentsCatalogMap: options.treatmentsCatalogMap,
    nowIso,
    excludeAssignmentKeys: serverTreatmentAssignmentKeys
  });
  const serverStockItemIds = new Set(
    (options.visit.stockItems ?? [])
      .filter((stockItem) => !options.removedStockItemIds.has(stockItem.id))
      .map((stockItem) => stockItem.stockItemId)
  );
  const pendingStockItems = materializePendingStockItemsForVisit({
    pendingStockItems: options.effectiveChanges.addStockItems,
    visitId: options.visit.id,
    nowIso,
    excludeStockItemIds: serverStockItemIds
  });
  const mergedServerTreatments = sortToothTreatmentsByAssignmentOrder(
    options.visit.toothTreatments
      .filter((treatment) => !options.removedTreatmentIds.has(treatment.id))
      .map((treatment) =>
        mergeServerToothTreatment(
          treatment,
          options.treatmentUpdatesMap.get(treatment.id)
        )
      )
  );
  const mergedTreatments = [...mergedServerTreatments, ...pendingTreatments];
  const mergedStockItems = [
    ...(options.visit.stockItems ?? [])
      .filter((stockItem) => !options.removedStockItemIds.has(stockItem.id))
      .map((stockItem) =>
        mergeServerStockItem(
          stockItem,
          options.stockItemUpdatesMap.get(stockItem.id)
        )
      ),
    ...pendingStockItems
  ];
  const treatmentsTotal = sumTreatmentEffectivePrices(mergedTreatments);
  const mergedTreatmentPriceOverrides = {
    ...normalizeVisitPriceOverrides(options.visit.treatmentPriceOverrides),
    ...normalizeVisitPriceOverrides(
      options.visitUpdate?.data.treatmentPriceOverrides
    )
  };
  const nextVisit: VisitResponse = {
    ...options.visit,
    ...(options.visitUpdate?.data ?? {}),
    patientArrived: resolveOptimisticPatientArrived(
      options.visitUpdate,
      options.visit.patientArrived
    ),
    patientArrivedAt: null,
    treatmentPriceOverrides: mergedTreatmentPriceOverrides,
    toothTreatments: mergedTreatments,
    stockItems: mergedStockItems,
    totalPrice: treatmentsTotal,
    invoiceStatus: resolveOptimisticInvoiceStatus(options.visit, treatmentsTotal)
  };

  return reusePreviousVisitIfEqual(options.previousVisitsById, nextVisit);
}

interface BuildProvisionalVisitOptions {
  pendingVisit: PendingVisitCreate;
  effectiveChanges: PendingChanges;
  treatmentsCatalogMap: Map<string, TreatmentCatalogItem>;
  dentistOptions: BuildOptimisticVisitsDentistOption[];
  patientDefaultDentition: DentitionMode;
  patientName: string;
  organizationId: string;
  previousVisitsById: Map<string, VisitResponse>;
  getNowIso: () => string;
}

function buildProvisionalVisit(
  options: BuildProvisionalVisitOptions
): VisitResponse {
  const nowIso = options.getNowIso();
  const pendingTreatments = materializePendingTreatmentsForVisit({
    pendingTreatments: options.effectiveChanges.addTreatments,
    visitId: options.pendingVisit.tempId,
    treatmentsCatalogMap: options.treatmentsCatalogMap,
    nowIso
  });
  const pendingStockItems = materializePendingStockItemsForVisit({
    pendingStockItems: options.effectiveChanges.addStockItems,
    visitId: options.pendingVisit.tempId,
    nowIso
  });
  const treatmentsTotal = sumTreatmentEffectivePrices(pendingTreatments);
  const dentist = options.dentistOptions.find(
    (option) => option.id === options.pendingVisit.data.dentistId
  );
  const nextVisit: VisitResponse = {
    id: options.pendingVisit.tempId,
    patientId: options.pendingVisit.data.patientId,
    patientName: options.patientName,
    dentistId: options.pendingVisit.data.dentistId,
    branchId: options.pendingVisit.data.branchId,
    treatmentPlanId: options.pendingVisit.data.treatmentPlanId ?? null,
    organizationId: options.organizationId,
    title: options.pendingVisit.data.title ?? null,
    notes: options.pendingVisit.data.notes ?? null,
    treatmentPriceOverrides: normalizeVisitPriceOverrides(
      options.pendingVisit.data.treatmentPriceOverrides
    ),
    dentition:
      options.pendingVisit.data.dentition ?? options.patientDefaultDentition,
    status: options.pendingVisit.data.scheduledAt
      ? ('scheduled' as const)
      : ('draft' as const),
    scheduledAt: options.pendingVisit.data.scheduledAt ?? null,
    endTime: options.pendingVisit.data.endTime ?? null,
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
    createdAt: nowIso,
    updatedAt: nowIso
  };

  return reusePreviousVisitIfEqual(options.previousVisitsById, nextVisit);
}

export function buildOptimisticVisits(
  options: BuildOptimisticVisitsOptions
): VisitResponse[] {
  const getNowIso = options.nowIso ?? (() => new Date().toISOString());
  const previousVisitsById = new Map(
    (options.previousVisits ?? []).map((visit) => [visit.id, visit])
  );
  const patientName =
    options.serverVisits[0]?.patientName ??
    options.previousVisits?.[0]?.patientName ??
    '';
  const organizationId =
    options.serverVisits[0]?.organizationId ??
    options.previousVisits?.[0]?.organizationId ??
    '';
  const effectiveChanges =
    options.syncCompleted && options.savingSnapshot
      ? reconcileSyncedChanges(
          options.pendingChanges,
          options.savingSnapshot,
          options.createdVisitIdsByTempId
        )
      : options.pendingChanges;

  const deletedIds = new Set(effectiveChanges.deleteVisitIds);
  const removedTreatmentIds = new Set(effectiveChanges.removeTreatmentIds);
  const removedStockItemIds = new Set(effectiveChanges.removeStockItemIds);

  const treatmentUpdatesMap = new Map(
    effectiveChanges.updateTreatments.map((update) => [
      update.toothTreatmentId,
      update
    ])
  );
  const stockItemUpdatesMap = new Map(
    effectiveChanges.updateStockItems.map((update) => [update.id, update])
  );
  const visitUpdatesMap = new Map(
    effectiveChanges.updateVisits.map((update) => [update.visitId, update])
  );

  const mergedVisits = options.serverVisits
    .filter((visit) => !deletedIds.has(visit.id))
    .map((visit) =>
      mergeExistingServerVisit({
        visit,
        visitUpdate: visitUpdatesMap.get(visit.id),
        effectiveChanges,
        removedTreatmentIds,
        removedStockItemIds,
        treatmentUpdatesMap,
        stockItemUpdatesMap,
        treatmentsCatalogMap: options.treatmentsCatalogMap,
        previousVisitsById,
        getNowIso
      })
    );

  const newVisits = effectiveChanges.createVisits.map((pendingVisit) =>
    buildProvisionalVisit({
      pendingVisit,
      effectiveChanges,
      treatmentsCatalogMap: options.treatmentsCatalogMap,
      dentistOptions: options.dentistOptions,
      patientDefaultDentition: options.patientDefaultDentition,
      patientName,
      organizationId,
      previousVisitsById,
      getNowIso
    })
  );

  return [...mergedVisits, ...newVisits];
}
