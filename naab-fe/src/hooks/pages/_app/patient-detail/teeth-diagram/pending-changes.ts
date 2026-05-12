import type {
  AddToothTreatmentRequest,
  BatchSyncRequest,
  CreateVisitRequest,
  UpdateVisitRequest,
  VisitResponse
} from '@/lib/convex/data/visits';
import { parseNumeric } from '@/utils/common/currency';

export interface PendingVisitCreate {
  tempId: string;
  data: CreateVisitRequest;
}

export interface PendingVisitUpdate {
  visitId: string;
  data: Partial<UpdateVisitRequest>;
}

export interface PendingTreatmentAdd {
  tempId: string;
  visitId: string;
  body: AddToothTreatmentRequest;
  treatmentSnapshot?: {
    name: string;
    color: string;
    code?: string | null;
    price: string;
  };
}

export interface PendingTreatmentUpdate {
  toothTreatmentId: string;
  priceOverride: number | null;
}

export interface PendingStockItemAdd {
  tempId: string;
  visitId: string;
  stockItemId: string;
  stockItemName: string;
  stockItemImageUrl?: string | null;
  quantity: number;
}

export interface PendingStockItemUpdate {
  id: string;
  quantity: number;
}

export interface PendingChanges {
  createVisits: PendingVisitCreate[];
  updateVisits: PendingVisitUpdate[];
  deleteVisitIds: string[];
  addTreatments: PendingTreatmentAdd[];
  removeTreatmentIds: string[];
  updateTreatments: PendingTreatmentUpdate[];
  addStockItems: PendingStockItemAdd[];
  removeStockItemIds: string[];
  updateStockItems: PendingStockItemUpdate[];
}

export type BatchSyncOperations = BatchSyncRequest['operations'];

export const EMPTY_PENDING: PendingChanges = {
  createVisits: [],
  updateVisits: [],
  deleteVisitIds: [],
  addTreatments: [],
  removeTreatmentIds: [],
  updateTreatments: [],
  addStockItems: [],
  removeStockItemIds: [],
  updateStockItems: []
};

function subtractSyncedItems<T, Key>(
  current: T[],
  synced: T[],
  getKey: (item: T) => Key
): T[] {
  const syncedKeys = new Set(synced.map(getKey));

  return current.filter((item) => !syncedKeys.has(getKey(item)));
}

function subtractSyncedValues<T>(current: T[], synced: T[]): T[] {
  const syncedValues = new Set(synced);

  return current.filter((value) => !syncedValues.has(value));
}

export function subtractSyncedChanges(
  current: PendingChanges,
  synced: PendingChanges
): PendingChanges {
  return {
    createVisits: subtractSyncedItems(
      current.createVisits,
      synced.createVisits,
      (v) => v.tempId
    ),
    updateVisits: subtractSyncedItems(
      current.updateVisits,
      synced.updateVisits,
      (u) => u.visitId
    ),
    deleteVisitIds: subtractSyncedValues(
      current.deleteVisitIds,
      synced.deleteVisitIds
    ),
    addTreatments: subtractSyncedItems(
      current.addTreatments,
      synced.addTreatments,
      (t) => t.tempId
    ),
    removeTreatmentIds: subtractSyncedValues(
      current.removeTreatmentIds,
      synced.removeTreatmentIds
    ),
    updateTreatments: subtractSyncedItems(
      current.updateTreatments,
      synced.updateTreatments,
      (u) => u.toothTreatmentId
    ),
    addStockItems: subtractSyncedItems(
      current.addStockItems,
      synced.addStockItems,
      (s) => s.tempId
    ),
    removeStockItemIds: subtractSyncedValues(
      current.removeStockItemIds,
      synced.removeStockItemIds
    ),
    updateStockItems: subtractSyncedItems(
      current.updateStockItems,
      synced.updateStockItems,
      (u) => u.id
    )
  };
}

function normalizeOptionalValue<T>(value: T | null | undefined): T | null {
  return value ?? null;
}

function hasOptionalValueChanged<T>(
  current: T | null | undefined,
  synced: T | null | undefined
): boolean {
  return normalizeOptionalValue(current) !== normalizeOptionalValue(synced);
}

export function normalizeVisitPriceOverrides(
  overrides?: Record<string, number> | null
): Record<string, number> {
  if (!overrides) return {};

  return Object.entries(overrides).reduce(
    (acc, [treatmentId, price]) => {
      const normalizedPrice = parseNumeric(price);
      if (Number.isFinite(normalizedPrice) && normalizedPrice >= 0) {
        acc[treatmentId] = normalizedPrice;
      }

      return acc;
    },
    {} as Record<string, number>
  );
}

export function areNumberRecordsEqual(
  left: Record<string, number>,
  right: Record<string, number>
): boolean {
  const leftEntries = Object.entries(left);
  const rightEntries = Object.entries(right);

  if (leftEntries.length !== rightEntries.length) {
    return false;
  }

  return leftEntries.every(([key, value]) => right[key] === value);
}

export function getCreateVisitUpdateBody(
  current: CreateVisitRequest,
  synced: CreateVisitRequest
): Partial<UpdateVisitRequest> | null {
  const updateBody: Partial<UpdateVisitRequest> = {};

  if (hasOptionalValueChanged(current.title, synced.title)) {
    updateBody.title = current.title ?? null;
  }

  if (hasOptionalValueChanged(current.notes, synced.notes)) {
    updateBody.notes = current.notes ?? null;
  }

  if (current.dentistId !== synced.dentistId) {
    updateBody.dentistId = current.dentistId;
  }

  if (current.branchId !== synced.branchId) {
    updateBody.branchId = current.branchId;
  }

  if (hasOptionalValueChanged(current.scheduledAt, synced.scheduledAt)) {
    updateBody.scheduledAt = current.scheduledAt ?? null;
  }

  if (hasOptionalValueChanged(current.endTime, synced.endTime)) {
    updateBody.endTime = current.endTime ?? null;
  }

  if (
    current.status !== synced.status &&
    (current.status === 'draft' || current.status === 'scheduled')
  ) {
    updateBody.status = current.status;
  }

  const currentPriceOverrides = normalizeVisitPriceOverrides(
    current.treatmentPriceOverrides
  );
  const syncedPriceOverrides = normalizeVisitPriceOverrides(
    synced.treatmentPriceOverrides
  );

  if (!areNumberRecordsEqual(currentPriceOverrides, syncedPriceOverrides)) {
    updateBody.treatmentPriceOverrides = currentPriceOverrides;
  }

  return Object.keys(updateBody).length > 0 ? updateBody : null;
}

export function upsertPendingVisitUpdate(
  updates: PendingVisitUpdate[],
  update: PendingVisitUpdate
): PendingVisitUpdate[] {
  const existingIndex = updates.findIndex((u) => u.visitId === update.visitId);

  if (existingIndex === -1) {
    return [...updates, update];
  }

  return updates.map((item, index) =>
    index === existingIndex
      ? { ...item, data: { ...item.data, ...update.data } }
      : item
  );
}

function remapVisitId(
  visitId: string,
  createdVisitIdsByTempId: ReadonlyMap<string, string>
): string {
  return createdVisitIdsByTempId.get(visitId) ?? visitId;
}

export function remapPendingChangesVisitIds(
  changes: PendingChanges,
  createdVisitIdsByTempId: ReadonlyMap<string, string>
): PendingChanges {
  if (createdVisitIdsByTempId.size === 0) {
    return changes;
  }

  return {
    ...changes,
    updateVisits: changes.updateVisits.reduce<PendingVisitUpdate[]>(
      (updates, update) =>
        upsertPendingVisitUpdate(updates, {
          ...update,
          visitId: remapVisitId(update.visitId, createdVisitIdsByTempId)
        }),
      []
    ),
    deleteVisitIds: Array.from(
      new Set(
        changes.deleteVisitIds.map((visitId) =>
          remapVisitId(visitId, createdVisitIdsByTempId)
        )
      )
    ),
    addTreatments: changes.addTreatments.map((treatment) => {
      const visitId = remapVisitId(treatment.visitId, createdVisitIdsByTempId);

      return visitId === treatment.visitId
        ? treatment
        : { ...treatment, visitId };
    }),
    addStockItems: changes.addStockItems.map((stockItem) => {
      const visitId = remapVisitId(stockItem.visitId, createdVisitIdsByTempId);

      return visitId === stockItem.visitId
        ? stockItem
        : { ...stockItem, visitId };
    })
  };
}

export function reconcileSyncedChanges(
  current: PendingChanges,
  synced: PendingChanges,
  createdVisitIdsByTempId: ReadonlyMap<string, string>
): PendingChanges {
  const next = remapPendingChangesVisitIds(
    subtractSyncedChanges(current, synced),
    createdVisitIdsByTempId
  );

  let updateVisits = next.updateVisits;

  for (const syncedCreate of synced.createVisits) {
    const realId = createdVisitIdsByTempId.get(syncedCreate.tempId);
    if (!realId) {
      continue;
    }

    const currentCreate = current.createVisits.find(
      (create) => create.tempId === syncedCreate.tempId
    );
    if (!currentCreate) {
      continue;
    }

    const updateBody = getCreateVisitUpdateBody(
      currentCreate.data,
      syncedCreate.data
    );
    if (!updateBody) {
      continue;
    }

    updateVisits = upsertPendingVisitUpdate(updateVisits, {
      visitId: realId,
      data: updateBody
    });
  }

  return updateVisits === next.updateVisits ? next : { ...next, updateVisits };
}

export function computeInvoicesRefetchAfterFirstTreatment(
  pendingChanges: PendingChanges,
  addTreatmentsForSync: PendingTreatmentAdd[],
  serverVisits: VisitResponse[]
): boolean {
  if (addTreatmentsForSync.length === 0) {
    return false;
  }

  const serverById = new Map(serverVisits.map((v) => [v.id, v]));
  const removedIds = new Set(pendingChanges.removeTreatmentIds);

  for (const add of addTreatmentsForSync) {
    const vid = add.visitId;
    if (vid.startsWith('temp-')) {
      return true;
    }

    const visit = serverById.get(vid);
    if (!visit) {
      continue;
    }

    const priorCount = visit.toothTreatments.filter(
      (tt) => !removedIds.has(tt.id)
    ).length;

    if (priorCount === 0) {
      return true;
    }
  }

  return false;
}
