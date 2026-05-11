import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from '@/lib/convex/data/auth';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as treatmentsHooks } from '@/lib/convex/data/treatments';
import {
  type AddToothTreatmentRequest,
  type BatchSyncDentistContext,
  type BatchSyncRequest,
  type BatchSyncResponse,
  type CreateVisitRequest,
  type DentitionMode,
  type UpdateVisitRequest,
  type VisitListFilters,
  type VisitResponse,
  type VisitStockItemResponse,
  hooks as visitsHooks
} from '@/lib/convex/data/visits';
import { useSearch } from '@tanstack/react-router';
import { addMinutes } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/debounce';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { areArraysEqual } from '@/utils/common/arrays';
import { createClientId } from '@/utils/common/client-id';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

export function isVisitEditLocked(_visit: VisitResponse | null): boolean {
  return false;
}

export interface PriceOverrideState {
  treatmentId: string;
  treatmentName: string;
  originalPrice: number;
  overriddenPrice: number | null;
}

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

interface PendingVisitIdResolution {
  promise: Promise<string | null>;
  resolve: (visitId: string | null) => void;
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

type BatchSyncOperations = BatchSyncRequest['operations'];

const EMPTY_PENDING: PendingChanges = {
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

const DEFAULT_CREATED_VISIT_DURATION_MINUTES = 15;
const NEW_VISIT_AUTO_SAVE_DELAY_MS = 220;
const locallyCreatedVisitIdsByPatientId = new Map<string, Set<string>>();

function generateTempId(): string {
  return `temp-${createClientId()}`;
}

function markVisitCreatedLocally(patientId: string, visitId: string) {
  const currentIds = locallyCreatedVisitIdsByPatientId.get(patientId);
  if (currentIds) {
    currentIds.add(visitId);

    return;
  }

  locallyCreatedVisitIdsByPatientId.set(patientId, new Set([visitId]));
}

function wasVisitCreatedLocally(patientId: string, visitId: string | null) {
  return (
    !!visitId && locallyCreatedVisitIdsByPatientId.get(patientId)?.has(visitId)
  );
}

function getInitialVisitIdFromUrl(patientId: string, visitId: string | null) {
  return wasVisitCreatedLocally(patientId, visitId) ? null : visitId;
}

interface TreatmentCatalogItem {
  id: string;
  name: string;
  color: string;
  price: string;
  code?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

type ToothTreatmentMap = Record<
  number,
  { color: string; treatmentIds: string[] }
>;

type VisitToothTreatment = VisitResponse['toothTreatments'][number];

function getToothTreatmentAssignmentKey(
  toothNumber: number,
  treatmentId: string
): string {
  return `${toothNumber}:${treatmentId}`;
}

function getVisitDentition(visit: {
  dentition?: DentitionMode | null;
}): DentitionMode {
  return visit.dentition ?? 'adult';
}

function parseIsoTimestamp(value?: string | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

function compareTreatmentCatalogNewestFirst(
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
  nowIso: string;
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
    effectivePrice,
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

function getVisitSortTimestamp(
  visit: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>
): number {
  const source = visit.scheduledAt ?? visit.createdAt;
  const parsed = new Date(source).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

function pickFallbackVisitWhenCurrentMissing(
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

function normalizeVisitPriceOverrides(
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

function areNumberRecordsEqual(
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

function areNumberMapsEqual(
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

function areToothTreatmentMapsEqual(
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

function subtractSyncedChanges(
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

function getCreateVisitUpdateBody(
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

function upsertPendingVisitUpdate(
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

function remapPendingChangesVisitIds(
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

function reconcileSyncedChanges(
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

function computeInvoicesRefetchAfterFirstTreatment(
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

export type TeethDiagramHook = ReturnType<typeof useTeethDiagram>;

export function useTeethDiagram(patientDetail: PatientDetailHook) {
  const { t } = useTranslation();
  const patientId = patientDetail.patientId;
  const patientDefaultDentition: DentitionMode = patientDetail.patient.isChild
    ? 'child'
    : 'adult';
  const visitIdFromUrl = useSearch({
    from: '/_app/patients_/$patientId',
    select: (s) => s.visitId
  });
  const normalizedVisitIdFromUrl = visitIdFromUrl ?? null;
  const initialVisitIdFromUrl = getInitialVisitIdFromUrl(
    patientId,
    normalizedVisitIdFromUrl
  );
  const initialVisitIdFromUrlRef = useRef<string | null>(initialVisitIdFromUrl);
  const initializedPatientIdRef = useRef(patientId);

  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(
    () => initialVisitIdFromUrlRef.current
  );
  const [selectedToothNumber, setSelectedToothNumber] = useState<number | null>(
    null
  );

  useEffect(() => {
    if (initializedPatientIdRef.current === patientId) {
      return;
    }

    initializedPatientIdRef.current = patientId;
    initialVisitIdFromUrlRef.current = initialVisitIdFromUrl;
    setSelectedVisitId(initialVisitIdFromUrl);
    setSelectedToothNumber(null);
  }, [initialVisitIdFromUrl, patientId]);

  const [catalogSearch, setCatalogSearch] = useState('');
  const debouncedCatalogSearch = useDebounce(
    catalogSearch,
    SEARCH_INPUT_DEBOUNCE_MS
  );
  const [priceOverrideDialog, setPriceOverrideDialog] =
    useState<PriceOverrideState | null>(null);
  const [sessionPriceOverridesByVisitId, setSessionPriceOverridesByVisitId] =
    useState<Record<string, Record<string, number>>>({});

  const [pendingChanges, setPendingChanges] =
    useState<PendingChanges>(EMPTY_PENDING);
  const [visitFilters, setVisitFilters] = useState<VisitListFilters>({});
  const tempIdMapRef = useRef<Map<string, string>>(new Map());
  const visitRenderIdsRef = useRef<Map<string, string>>(new Map());
  const savingSnapshotRef = useRef<PendingChanges | null>(null);
  const pendingChangesRef = useRef<PendingChanges>(EMPTY_PENDING);
  const batchSavePromiseRef = useRef<Promise<BatchSyncResponse> | null>(null);
  const pendingVisitIdResolutionsRef = useRef<
    Map<string, PendingVisitIdResolution>
  >(new Map());
  const invoicesRefetchAfterFirstTreatmentRef = useRef(false);
  const removalPreAppliedPatientPriceDeltaRef = useRef(0);
  const syncCompletedRef = useRef(false);
  const previousVisitsRef = useRef<VisitResponse[] | null>(null);
  const previousPriceOverridesRef = useRef<Map<string, number> | null>(null);
  const previousToothTreatmentMapRef = useRef<ToothTreatmentMap | null>(null);

  pendingChangesRef.current = pendingChanges;

  const getVisitIdResolution = useCallback((tempId: string) => {
    const existing = pendingVisitIdResolutionsRef.current.get(tempId);
    if (existing) {
      return existing;
    }

    let resolve!: (visitId: string | null) => void;
    const promise = new Promise<string | null>((promiseResolve) => {
      resolve = promiseResolve;
    });
    const resolution = { promise, resolve };
    pendingVisitIdResolutionsRef.current.set(tempId, resolution);

    return resolution;
  }, []);

  const settleVisitIdResolution = useCallback(
    (tempId: string, visitId: string | null) => {
      const resolution = pendingVisitIdResolutionsRef.current.get(tempId);
      if (!resolution) {
        return;
      }

      resolution.resolve(visitId);
      pendingVisitIdResolutionsRef.current.delete(tempId);
    },
    []
  );

  const settleVisitIdResolutions = useCallback(
    (
      snapshot: PendingChanges | null,
      createdVisitIdsByTempId: ReadonlyMap<string, string>
    ) => {
      if (!snapshot) {
        for (const [
          tempId,
          resolution
        ] of pendingVisitIdResolutionsRef.current) {
          resolution.resolve(createdVisitIdsByTempId.get(tempId) ?? null);
        }
        pendingVisitIdResolutionsRef.current.clear();

        return;
      }

      for (const pendingVisit of snapshot.createVisits) {
        settleVisitIdResolution(
          pendingVisit.tempId,
          createdVisitIdsByTempId.get(pendingVisit.tempId) ?? null
        );
      }
    },
    [settleVisitIdResolution]
  );

  const clearPendingVisitIdResolutions = useCallback(() => {
    for (const resolution of pendingVisitIdResolutionsRef.current.values()) {
      resolution.resolve(null);
    }
    pendingVisitIdResolutionsRef.current.clear();
  }, []);

  useEffect(() => {
    tempIdMapRef.current.clear();
    visitRenderIdsRef.current.clear();
    clearPendingVisitIdResolutions();
  }, [clearPendingVisitIdResolutions, patientId]);

  const sessionQuery = useSession();
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const currentUserId = sessionQuery.data?.user?.id;
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);

  const dentistsSummaryQuery = dentistsHooks.useGetDentistsSummary({
    page: 1,
    limit: 100
  });
  const branchesQuery = branchesHooks.useGetBranches({
    limit: 100,
    isActive: true
  });

  const dentistOptions = useMemo(
    () => dentistsSummaryQuery.data?.data ?? [],
    [dentistsSummaryQuery.data?.data]
  );
  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );

  const defaultDentistId = useMemo(() => {
    if (!currentUserId) return null;

    return (
      dentistOptions.find((d) => d.userId === currentUserId)?.id ??
      dentistOptions[0]?.id ??
      null
    );
  }, [currentUserId, dentistOptions]);

  const defaultBranchId = useDefaultBranchId(branchOptions) ?? null;

  const consumePendingAddVisit = usePendingAddVisitStore(
    (state) => state.consumePending
  );

  const visitsQuery = visitsHooks.useGetVisits(
    {
      patientId,
      limit: 500,
      ...visitFilters
    },
    {
      staleWhileRevalidate: true
    }
  );
  const allVisitsQuery = visitsHooks.useGetVisits(
    { patientId, limit: 500 },
    { staleWhileRevalidate: true }
  );
  const allPatientVisits = useMemo(
    () => allVisitsQuery.data?.data ?? [],
    [allVisitsQuery.data]
  );
  const toothHistoryQuery = visitsHooks.useGetToothHistory(patientId);
  const debouncedCatalogSearchValue = debouncedCatalogSearch.trim();
  const hasDebouncedCatalogSearch = debouncedCatalogSearchValue.length > 0;
  const allTreatmentsCatalogQuery = treatmentsHooks.useGetTreatmentsSummary(
    undefined,
    {
      staleWhileRevalidate: true
    }
  );
  const treatmentsCatalogQuery = treatmentsHooks.useGetTreatmentsSummary(
    {
      isActive: true
    },
    {
      staleWhileRevalidate: true
    }
  );
  const filteredTreatmentsCatalogQuery =
    treatmentsHooks.useGetTreatmentsSummary(
      {
        isActive: true,
        search: debouncedCatalogSearchValue
      },
      {
        enabled: hasDebouncedCatalogSearch,
        staleWhileRevalidate: true
      }
    );

  const serverVisits = useMemo(
    () => visitsQuery.data?.data ?? [],
    [visitsQuery.data]
  );

  const treatmentsCatalog = useMemo<TreatmentCatalogItem[]>(() => {
    const data = treatmentsCatalogQuery.data?.data ?? [];

    return [...data].sort(compareTreatmentCatalogNewestFirst);
  }, [treatmentsCatalogQuery.data]);
  const isTreatmentsCatalogEmpty =
    (allTreatmentsCatalogQuery.data?.data.length ??
      treatmentsCatalog.length) === 0;

  const treatmentsCatalogMap = useMemo(
    () => new Map(treatmentsCatalog.map((t) => [t.id, t])),
    [treatmentsCatalog]
  );

  const visits = useMemo((): VisitResponse[] => {
    const previousVisitsById = new Map(
      (previousVisitsRef.current ?? []).map((visit) => [visit.id, visit])
    );
    const effectiveChanges =
      syncCompletedRef.current && savingSnapshotRef.current
        ? reconcileSyncedChanges(
            pendingChanges,
            savingSnapshotRef.current,
            tempIdMapRef.current
          )
        : pendingChanges;

    const deletedIds = new Set(effectiveChanges.deleteVisitIds);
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

    const mergedVisits = serverVisits
      .filter((v) => !deletedIds.has(v.id))
      .map((visit) => {
        const visitUpdate = visitUpdatesMap.get(visit.id);
        const nowIso = new Date().toISOString();

        const serverTreatmentKeys = new Set(
          visit.toothTreatments
            .filter((tt) => !removedTreatmentIds.has(tt.id))
            .map((tt) =>
              getToothTreatmentAssignmentKey(tt.toothNumber, tt.treatmentId)
            )
        );

        const seenPendingTreatmentKeys = new Set<string>();
        const pendingTreatments = effectiveChanges.addTreatments
          .filter((t) => t.visitId === visit.id)
          .filter((t) => {
            const key = getToothTreatmentAssignmentKey(
              t.body.toothNumber,
              t.body.treatmentId
            );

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
              treatmentsCatalogMap,
              nowIso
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
            createPendingStockItem(pendingStockItem, visit.id, nowIso)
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
        const mergedTreatmentPriceOverrides = {
          ...normalizeVisitPriceOverrides(visit.treatmentPriceOverrides),
          ...normalizeVisitPriceOverrides(
            visitUpdate?.data.treatmentPriceOverrides
          )
        };

        const nextVisit = {
          ...visit,
          ...(visitUpdate?.data ?? {}),
          treatmentPriceOverrides: mergedTreatmentPriceOverrides,
          toothTreatments: mergedTreatments,
          stockItems: mergedStockItems,
          totalPrice: treatmentsTotal
        };

        const previousVisit = previousVisitsById.get(nextVisit.id);

        if (previousVisit && areVisitsEqual(previousVisit, nextVisit)) {
          return previousVisit;
        }

        return nextVisit;
      });

    const newVisits = effectiveChanges.createVisits.map((pv) => {
      const nowIso = new Date().toISOString();
      const seenPendingTreatmentKeys = new Set<string>();
      const pendingTreatments = effectiveChanges.addTreatments
        .filter((t) => t.visitId === pv.tempId)
        .filter((t) => {
          const key = getToothTreatmentAssignmentKey(
            t.body.toothNumber,
            t.body.treatmentId
          );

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
            treatmentsCatalogMap,
            nowIso
          })
        );

      const pendingStockItems = effectiveChanges.addStockItems
        .filter((s) => s.visitId === pv.tempId)
        .map((pendingStockItem) =>
          createPendingStockItem(pendingStockItem, pv.tempId, nowIso)
        );

      const treatmentsTotal = pendingTreatments.reduce(
        (sum, tt) => sum + parseNumeric(tt.effectivePrice),
        0
      );

      const dentist = dentistOptions.find((d) => d.id === pv.data.dentistId);

      const nextVisit = {
        id: pv.tempId,
        patientId: pv.data.patientId,
        dentistId: pv.data.dentistId,
        branchId: pv.data.branchId,
        treatmentPlanId: pv.data.treatmentPlanId ?? null,
        organizationId: '',
        title: pv.data.title ?? null,
        notes: pv.data.notes ?? null,
        treatmentPriceOverrides: normalizeVisitPriceOverrides(
          pv.data.treatmentPriceOverrides
        ),
        dentition: pv.data.dentition ?? patientDefaultDentition,
        status: pv.data.scheduledAt
          ? ('scheduled' as const)
          : ('draft' as const),
        scheduledAt: pv.data.scheduledAt ?? null,
        endTime: pv.data.endTime ?? null,
        checkedInAt: null,
        completedAt: null,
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

      const previousVisit = previousVisitsById.get(nextVisit.id);

      if (previousVisit && areVisitsEqual(previousVisit, nextVisit)) {
        return previousVisit;
      }

      return nextVisit;
    });

    return [...mergedVisits, ...newVisits] as VisitResponse[];
  }, [
    serverVisits,
    pendingChanges,
    treatmentsCatalogMap,
    dentistOptions,
    patientDefaultDentition
  ]);

  useEffect(() => {
    if (!selectedVisitId || selectedVisitId.startsWith('temp-')) {
      return;
    }

    const selectionInvalid =
      pendingChanges.deleteVisitIds.includes(selectedVisitId) ||
      (!visits.some((visit) => visit.id === selectedVisitId) &&
        !visitsQuery.isLoading);

    if (!selectionInvalid) {
      return;
    }

    const nextId = pickFallbackVisitWhenCurrentMissing(
      selectedVisitId,
      visits,
      allPatientVisits
    );
    setSelectedVisitId(nextId);
    setSelectedToothNumber(null);
  }, [
    selectedVisitId,
    visits,
    allPatientVisits,
    pendingChanges.deleteVisitIds,
    visitsQuery.isLoading
  ]);

  useEffect(() => {
    if (visits.length === 0 || selectedVisitId) {
      return;
    }

    if (
      initialVisitIdFromUrlRef.current &&
      visits.some((visit) => visit.id === initialVisitIdFromUrlRef.current)
    ) {
      return;
    }

    const sortedVisits = [...visits].sort((a, b) => {
      return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
    });
    const firstVisit = sortedVisits[0];
    if (firstVisit) {
      setSelectedVisitId(firstVisit.id);
    }
  }, [visits, selectedVisitId]);

  const selectedVisit = useMemo(
    () => visits.find((v) => v.id === selectedVisitId) ?? null,
    [visits, selectedVisitId]
  );
  const activeDentition = selectedVisit
    ? getVisitDentition(selectedVisit)
    : patientDefaultDentition;

  useEffect(() => {
    setSelectedToothNumber(null);
  }, [activeDentition]);

  const priceOverrides = useMemo(() => {
    if (!selectedVisit) {
      const nextPriceOverrides = new Map<string, number>();
      const previousPriceOverrides = previousPriceOverridesRef.current;

      if (
        previousPriceOverrides &&
        areNumberMapsEqual(previousPriceOverrides, nextPriceOverrides)
      ) {
        return previousPriceOverrides;
      }

      return nextPriceOverrides;
    }

    const nextPriceOverrides = new Map(
      Object.entries(sessionPriceOverridesByVisitId[selectedVisit.id] ?? {})
    );

    const previousPriceOverrides = previousPriceOverridesRef.current;

    if (
      previousPriceOverrides &&
      areNumberMapsEqual(previousPriceOverrides, nextPriceOverrides)
    ) {
      return previousPriceOverrides;
    }

    return nextPriceOverrides;
  }, [selectedVisit, sessionPriceOverridesByVisitId]);

  const toothHistory = useMemo(
    () => toothHistoryQuery.data?.data ?? [],
    [toothHistoryQuery.data]
  );

  const filteredCatalog = useMemo<TreatmentCatalogItem[]>(() => {
    if (!hasDebouncedCatalogSearch) {
      return treatmentsCatalog;
    }

    const data = filteredTreatmentsCatalogQuery.data?.data ?? [];

    return [...data].sort(compareTreatmentCatalogNewestFirst);
  }, [
    filteredTreatmentsCatalogQuery.data,
    hasDebouncedCatalogSearch,
    treatmentsCatalog
  ]);

  const isCatalogFiltering =
    catalogSearch !== debouncedCatalogSearch ||
    allTreatmentsCatalogQuery.isLoading ||
    treatmentsCatalogQuery.isLoading ||
    (hasDebouncedCatalogSearch && filteredTreatmentsCatalogQuery.isLoading);

  const filteredToothHistory = useMemo(() => {
    const activeHistory = toothHistory.filter(
      (historyItem) =>
        (historyItem.visitDentition ?? 'adult') === activeDentition
    );
    if (!selectedToothNumber) return activeHistory;

    return activeHistory.filter((h) => h.toothNumber === selectedToothNumber);
  }, [activeDentition, toothHistory, selectedToothNumber]);

  const toothTreatmentMap = useMemo(() => {
    const map: ToothTreatmentMap = {};

    if (selectedVisit) {
      for (const tt of selectedVisit.toothTreatments) {
        if (!map[tt.toothNumber]) {
          map[tt.toothNumber] = { color: tt.treatmentColor, treatmentIds: [] };
        }
        map[tt.toothNumber].treatmentIds.push(tt.treatmentId);
        map[tt.toothNumber].color = tt.treatmentColor;
      }
    } else {
      const sortedVisits = [...visits].sort((a, b) => {
        return getVisitSortTimestamp(a) - getVisitSortTimestamp(b);
      });

      for (const v of sortedVisits) {
        if (getVisitDentition(v) !== activeDentition) {
          continue;
        }
        for (const tt of v.toothTreatments) {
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

    const previousToothTreatmentMap = previousToothTreatmentMapRef.current;

    if (
      previousToothTreatmentMap &&
      areToothTreatmentMapsEqual(previousToothTreatmentMap, map)
    ) {
      return previousToothTreatmentMap;
    }

    return map;
  }, [activeDentition, selectedVisit, visits]);

  const batchSyncMutation = visitsHooks.useBatchSyncVisits({
    onSuccess: (data) => {
      removalPreAppliedPatientPriceDeltaRef.current = 0;
      const snapshot = savingSnapshotRef.current;
      const createdVisitIds = data.createdVisitIds ?? [];

      if (!snapshot) {
        invoicesRefetchAfterFirstTreatmentRef.current = false;
        setPendingChanges(EMPTY_PENDING);
        settleVisitIdResolutions(null, tempIdMapRef.current);

        return;
      }

      invoicesRefetchAfterFirstTreatmentRef.current = false;
      const createdVisitIdsByTempId = new Map<string, string>();
      snapshot.createVisits.forEach((pv, index) => {
        const realId = createdVisitIds[index];
        if (realId) {
          const renderId =
            visitRenderIdsRef.current.get(pv.tempId) ?? pv.tempId;
          markVisitCreatedLocally(patientId, realId);
          tempIdMapRef.current.set(pv.tempId, realId);
          createdVisitIdsByTempId.set(pv.tempId, realId);
          visitRenderIdsRef.current.delete(pv.tempId);
          visitRenderIdsRef.current.set(realId, renderId);
        }
      });
      settleVisitIdResolutions(snapshot, createdVisitIdsByTempId);
      setSessionPriceOverridesByVisitId((prev) => {
        let next: Record<string, Record<string, number>> | null = null;

        snapshot.createVisits.forEach((pv) => {
          const realId = createdVisitIdsByTempId.get(pv.tempId);
          if (!realId) return;

          const source = next ?? prev;
          const tempOverrides = source[pv.tempId];
          if (!tempOverrides) return;

          if (!next) {
            next = { ...prev };
          }

          next[realId] = { ...(next[realId] ?? {}), ...tempOverrides };
          delete next[pv.tempId];
        });

        return next ?? prev;
      });

      if (selectedVisitId?.startsWith('temp-')) {
        const realId = tempIdMapRef.current.get(selectedVisitId);
        if (realId) {
          setSelectedVisitId(realId);
        }
      }

      syncCompletedRef.current = true;

      queueMicrotask(() => {
        setPendingChanges((prev) =>
          reconcileSyncedChanges(prev, snapshot, createdVisitIdsByTempId)
        );
        savingSnapshotRef.current = null;
        syncCompletedRef.current = false;
      });
    },
    onError: () => {
      settleVisitIdResolutions(savingSnapshotRef.current, new Map());
      savingSnapshotRef.current = null;
      syncCompletedRef.current = false;
      invoicesRefetchAfterFirstTreatmentRef.current = false;
    }
  });

  const handleSelectVisit = useCallback((visitId: string | null) => {
    const resolvedVisitId = visitId?.startsWith('temp-')
      ? (tempIdMapRef.current.get(visitId) ?? visitId)
      : visitId;

    setSelectedVisitId(resolvedVisitId);
    setSelectedToothNumber(null);
  }, []);

  const getVisitRenderId = useCallback((visitId: string) => {
    return visitRenderIdsRef.current.get(visitId) ?? visitId;
  }, []);

  const handleSelectTooth = useCallback((toothNumber: number) => {
    setSelectedToothNumber((prev) =>
      prev === toothNumber ? null : toothNumber
    );
  }, []);

  const handleAddTreatmentToTooth = useCallback(
    (treatmentId: string, toothNumber: number) => {
      if (treatmentId.startsWith('local-treatment-')) {
        return;
      }

      const tempId = generateTempId();
      const treatment = treatmentsCatalogMap.get(treatmentId);
      const treatmentSnapshot = treatment
        ? {
            name: treatment.name,
            color: treatment.color,
            code: treatment.code ?? null,
            price: treatment.price
          }
        : undefined;

      let targetVisitId = selectedVisitId;
      let targetVisit: VisitResponse | null =
        visits.find((v) => v.id === targetVisitId) ?? null;

      if (!targetVisitId) {
        const draftVisit = visits.find(
          (v) =>
            v.status === 'draft' &&
            getVisitDentition(v) === patientDefaultDentition
        );
        if (draftVisit) {
          if (
            !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
              draftVisit.dentistId
            )
          ) {
            return;
          }
          targetVisitId = draftVisit.id;
          targetVisit = draftVisit;
          setSelectedVisitId(draftVisit.id);
        }
      }

      const priceOverride = targetVisitId
        ? (sessionPriceOverridesByVisitId[targetVisitId]?.[treatmentId] ?? null)
        : null;

      if (!targetVisitId) {
        const branchId = defaultBranchId;
        const dentistId = defaultDentistId;
        if (!branchId || !dentistId) return;
        if (!visitsTreatmentPlansPermissions.canCreateEditForDentist(dentistId))
          return;

        const newVisitTempId = generateTempId();
        visitRenderIdsRef.current.set(newVisitTempId, newVisitTempId);
        const now = new Date();
        const scheduledAt = useVisits ? now.toISOString() : null;
        const endTime = useVisits
          ? addMinutes(
              now,
              DEFAULT_CREATED_VISIT_DURATION_MINUTES
            ).toISOString()
          : null;
        setPendingChanges((prev) => ({
          ...prev,
          createVisits: [
            ...prev.createVisits,
            {
              tempId: newVisitTempId,
              data: {
                patientId,
                dentistId,
                branchId,
                treatmentPriceOverrides: {},
                scheduledAt,
                endTime,
                dentition: patientDefaultDentition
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
        setSelectedVisitId(newVisitTempId);

        return;
      }

      if (
        targetVisit &&
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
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

      setPendingChanges((prev) => {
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
      visitsTreatmentPlansPermissions,
      selectedVisitId,
      visits,
      patientId,
      defaultBranchId,
      defaultDentistId,
      treatmentsCatalogMap,
      sessionPriceOverridesByVisitId,
      patientDefaultDentition,
      useVisits
    ]
  );

  const handleRemoveToothTreatment = useCallback(
    async (visitId: string, toothTreatmentId: string) => {
      if (toothTreatmentId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addTreatments: prev.addTreatments.filter(
            (t) => t.tempId !== toothTreatmentId
          )
        }));

        return;
      }

      const targetVisit = visits.find((visit) => visit.id === visitId);
      const targetTreatment = targetVisit?.toothTreatments.find(
        (treatment) => treatment.id === toothTreatmentId
      );

      if (!targetVisit || !targetTreatment) {
        return;
      }

      let queuedRemoval = false;
      setPendingChanges((prev) => {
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
        removalPreAppliedPatientPriceDeltaRef.current += priceDelta;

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
    [visits, t, patientId]
  );

  const handleUpdateToothTreatmentPrice = useCallback(
    (_visitId: string, toothTreatmentId: string, newPrice: number | null) => {
      if (toothTreatmentId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addTreatments: prev.addTreatments.map((t) =>
            t.tempId === toothTreatmentId
              ? { ...t, body: { ...t.body, priceOverride: newPrice } }
              : t
          )
        }));
      } else {
        setPendingChanges((prev) => {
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
    []
  );

  const applyVisitUpdate = useCallback(
    (visitId: string, body: Partial<UpdateVisitRequest>) => {
      if (visitId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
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
        setPendingChanges((prev) => {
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
    []
  );

  const handleUpdateVisit = useCallback(
    (visitId: string, body: Partial<UpdateVisitRequest>) => {
      const visitRow = visits.find((v) => v.id === visitId);
      if (visitRow) {
        if (
          !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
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
          if (!visitsTreatmentPlansPermissions.canChangeAssignedDentist) {
            return;
          }

          if (
            !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
              nextDentistId
            )
          ) {
            return;
          }
        }
      }

      applyVisitUpdate(visitId, body);
    },
    [applyVisitUpdate, visitsTreatmentPlansPermissions, visits]
  );

  const handleDeleteVisit = useCallback(
    (visitId: string) => {
      const visitRow = visits.find((v) => v.id === visitId);
      if (
        visitRow &&
        !visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
          visitRow.dentistId
        )
      ) {
        return;
      }

      if (selectedVisitId === visitId) {
        const sortedVisits = [...visits].sort((a, b) => {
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
          setSelectedVisitId(nextVisit?.id ?? null);
        } else {
          setSelectedVisitId(null);
        }
      }

      if (visitId.startsWith('temp-')) {
        const wasCreateAlreadySent =
          savingSnapshotRef.current?.createVisits.some(
            (cv) => cv.tempId === visitId
          ) === true;

        setPendingChanges((prev) => ({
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
        setPendingChanges((prev) => ({
          ...prev,
          deleteVisitIds: [...prev.deleteVisitIds, visitId],
          updateVisits: prev.updateVisits.filter((u) => u.visitId !== visitId)
        }));
      }
      setSessionPriceOverridesByVisitId((prev) => {
        if (!Object.prototype.hasOwnProperty.call(prev, visitId)) {
          return prev;
        }

        const next = { ...prev };
        delete next[visitId];

        return next;
      });
    },
    [visitsTreatmentPlansPermissions, selectedVisitId, visits]
  );

  const handleCreateVisit = useCallback(
    (options?: {
      treatmentPlanId?: string | null;
      /** When false, the current selection is left unchanged (e.g. add visit inside a treatment plan). */
      selectNewVisit?: boolean;
    }) => {
      const branchId = defaultBranchId;
      const dentistId = defaultDentistId;
      if (!branchId || !dentistId) return;
      if (
        !visitsTreatmentPlansPermissions.canView ||
        !visitsTreatmentPlansPermissions.canCreateEditForDentist(dentistId)
      )
        return;

      const selectNewVisit = options?.selectNewVisit !== false;

      const tempId = generateTempId();
      visitRenderIdsRef.current.set(tempId, tempId);

      let scheduledAt: string | null = null;
      let endTime: string | null = null;

      if (useVisits) {
        const now = new Date();
        scheduledAt = now.toISOString();
        endTime = addMinutes(
          now,
          DEFAULT_CREATED_VISIT_DURATION_MINUTES
        ).toISOString();
      }

      setPendingChanges((prev) => ({
        ...prev,
        createVisits: [
          ...prev.createVisits,
          {
            tempId,
            data: {
              patientId,
              dentistId,
              branchId,
              treatmentPlanId: options?.treatmentPlanId ?? null,
              treatmentPriceOverrides: {},
              scheduledAt,
              endTime,
              dentition: patientDefaultDentition
            }
          }
        ]
      }));
      if (selectNewVisit) {
        setSelectedVisitId(tempId);
      }

      return { tempId, scheduledAt, endTime };
    },
    [
      patientId,
      visitsTreatmentPlansPermissions,
      defaultBranchId,
      defaultDentistId,
      patientDefaultDentition,
      useVisits
    ]
  );

  useEffect(() => {
    if (!defaultBranchId || !defaultDentistId) return;
    if (consumePendingAddVisit(patientId)) {
      handleCreateVisit();
    }
  }, [
    consumePendingAddVisit,
    defaultBranchId,
    defaultDentistId,
    handleCreateVisit,
    patientId
  ]);

  const handleSetPriceOverride = useCallback(
    (treatmentId: string, price: number | null) => {
      if (!selectedVisit) {
        setPriceOverrideDialog(null);

        return;
      }

      const normalizedPrice =
        price === null ? null : Math.max(0, parseNumeric(price));
      setSessionPriceOverridesByVisitId((prev) => {
        const currentVisitOverrides = { ...(prev[selectedVisit.id] ?? {}) };
        if (normalizedPrice === null) {
          delete currentVisitOverrides[treatmentId];
        } else {
          currentVisitOverrides[treatmentId] = normalizedPrice;
        }

        if (Object.keys(currentVisitOverrides).length === 0) {
          if (!Object.prototype.hasOwnProperty.call(prev, selectedVisit.id)) {
            return prev;
          }

          const next = { ...prev };
          delete next[selectedVisit.id];

          return next;
        }

        return {
          ...prev,
          [selectedVisit.id]: currentVisitOverrides
        };
      });
      setPriceOverrideDialog(null);
    },
    [selectedVisit]
  );

  const openPriceOverrideDialog = useCallback((state: PriceOverrideState) => {
    setPriceOverrideDialog(state);
  }, []);

  const closePriceOverrideDialog = useCallback(() => {
    setPriceOverrideDialog(null);
  }, []);

  const handleAddStockItem = useCallback(
    (
      visitId: string,
      stockItemId: string,
      stockItemName: string,
      stockItemImageUrl: string | null | undefined,
      quantity: number
    ) => {
      const tempId = generateTempId();
      const normalizedQuantity = Math.max(1, parseNumeric(quantity));
      setPendingChanges((prev) => ({
        ...prev,
        addStockItems: [
          ...prev.addStockItems,
          {
            tempId,
            visitId,
            stockItemId,
            stockItemName,
            stockItemImageUrl,
            quantity: normalizedQuantity
          }
        ]
      }));
    },
    []
  );

  const handleRemoveStockItem = useCallback(
    (_visitId: string, stockItemId: string) => {
      if (stockItemId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addStockItems: prev.addStockItems.filter(
            (s) => s.tempId !== stockItemId
          )
        }));
      } else {
        setPendingChanges((prev) => ({
          ...prev,
          removeStockItemIds: [...prev.removeStockItemIds, stockItemId]
        }));
      }
    },
    []
  );

  const handleUpdateStockItemQuantity = useCallback(
    (_visitId: string, stockItemId: string, quantity: number) => {
      const normalizedQuantity = Math.max(1, parseNumeric(quantity));

      if (stockItemId.startsWith('temp-')) {
        setPendingChanges((prev) => ({
          ...prev,
          addStockItems: prev.addStockItems.map((s) =>
            s.tempId === stockItemId
              ? { ...s, quantity: normalizedQuantity }
              : s
          )
        }));
      } else {
        setPendingChanges((prev) => {
          const existing = prev.updateStockItems.find(
            (u) => u.id === stockItemId
          );
          if (existing) {
            return {
              ...prev,
              updateStockItems: prev.updateStockItems.map((u) =>
                u.id === stockItemId
                  ? { ...u, quantity: normalizedQuantity }
                  : u
              )
            };
          }

          return {
            ...prev,
            updateStockItems: [
              ...prev.updateStockItems,
              { id: stockItemId, quantity: normalizedQuantity }
            ]
          };
        });
      }
    },
    []
  );

  const hasUnsavedChanges = useMemo(() => {
    return (
      pendingChanges.createVisits.length > 0 ||
      pendingChanges.updateVisits.length > 0 ||
      pendingChanges.deleteVisitIds.length > 0 ||
      pendingChanges.addTreatments.length > 0 ||
      pendingChanges.removeTreatmentIds.length > 0 ||
      pendingChanges.updateTreatments.length > 0 ||
      pendingChanges.addStockItems.length > 0 ||
      pendingChanges.removeStockItemIds.length > 0 ||
      pendingChanges.updateStockItems.length > 0
    );
  }, [pendingChanges]);

  const isSaving = batchSyncMutation.isPending;
  const autoSaveDelayMs =
    pendingChanges.createVisits.length > 0 ? NEW_VISIT_AUTO_SAVE_DELAY_MS : 0;

  useEffect(() => {
    previousVisitsRef.current = visits;
  }, [visits]);

  useEffect(() => {
    previousPriceOverridesRef.current = priceOverrides;
  }, [priceOverrides]);

  useEffect(() => {
    previousToothTreatmentMapRef.current = toothTreatmentMap;
  }, [toothTreatmentMap]);

  const batchSyncMutateAsync = batchSyncMutation.mutateAsync;

  const handleBatchSave = useCallback(() => {
    if (batchSavePromiseRef.current) {
      return batchSavePromiseRef.current;
    }

    const seenSyncTreatmentKeys = new Set<string>();
    const addTreatmentsForSync = pendingChanges.addTreatments.filter((t) => {
      const key = `${t.visitId}:${getToothTreatmentAssignmentKey(
        t.body.toothNumber,
        t.body.treatmentId
      )}`;

      if (seenSyncTreatmentKeys.has(key)) {
        return false;
      }

      seenSyncTreatmentKeys.add(key);

      return true;
    });

    invoicesRefetchAfterFirstTreatmentRef.current =
      computeInvoicesRefetchAfterFirstTreatment(
        pendingChanges,
        addTreatmentsForSync,
        serverVisits
      );

    savingSnapshotRef.current = pendingChanges;
    syncCompletedRef.current = false;

    const operations: BatchSyncOperations = {
      createVisits: pendingChanges.createVisits.map((cv) => cv.data),
      updateVisits: pendingChanges.updateVisits.map((uv) => ({
        visitId: uv.visitId,
        body: uv.data as UpdateVisitRequest
      })),
      deleteVisitIds: pendingChanges.deleteVisitIds,
      addTreatments: addTreatmentsForSync.map((t) => ({
        visitId: t.visitId.startsWith('temp-')
          ? `__temp_${pendingChanges.createVisits.findIndex((cv) => cv.tempId === t.visitId)}__`
          : t.visitId,
        body: t.body
      })),
      removeTreatmentIds: pendingChanges.removeTreatmentIds,
      updateTreatments: pendingChanges.updateTreatments,
      addStockItems: pendingChanges.addStockItems.map((s) => ({
        visitId: s.visitId.startsWith('temp-')
          ? `__temp_${pendingChanges.createVisits.findIndex((cv) => cv.tempId === s.visitId)}__`
          : s.visitId,
        stockItemId: s.stockItemId,
        quantity: s.quantity
      })),
      removeStockItemIds: pendingChanges.removeStockItemIds,
      updateStockItems: pendingChanges.updateStockItems
    };

    let dentistContext: BatchSyncDentistContext | null = null;
    const visitDentistId = selectedVisit?.dentistId ?? defaultDentistId;
    if (visitDentistId && permissions.dentistId) {
      dentistContext = {
        myDentistId: permissions.dentistId,
        visitDentistId,
        commissionRate: permissions.commissionRate
      };
    }

    const savePromise = batchSyncMutateAsync({
      patientId,
      operations,
      syncInvoices: true,
      dentistContext,
      preAppliedPatientPriceDelta: removalPreAppliedPatientPriceDeltaRef.current
    }).finally(() => {
      batchSavePromiseRef.current = null;
    });

    batchSavePromiseRef.current = savePromise;

    return savePromise;
  }, [
    pendingChanges,
    patientId,
    batchSyncMutateAsync,
    selectedVisitId,
    selectedVisit?.dentistId,
    defaultDentistId,
    permissions.dentistId,
    permissions.commissionRate,
    serverVisits
  ]);

  const resolveVisitId = useCallback(
    async (visitId: string): Promise<string | null> => {
      if (!visitId.startsWith('temp-')) {
        return visitId;
      }

      const knownRealId = tempIdMapRef.current.get(visitId);
      if (knownRealId) {
        return knownRealId;
      }

      const isPendingCreate = pendingChangesRef.current.createVisits.some(
        (create) => create.tempId === visitId
      );
      const isSavingCreate =
        savingSnapshotRef.current?.createVisits.some(
          (create) => create.tempId === visitId
        ) === true;

      if (!isPendingCreate && !isSavingCreate) {
        return null;
      }

      const resolution = getVisitIdResolution(visitId);

      if (isPendingCreate && !batchSavePromiseRef.current) {
        handleBatchSave().catch(() => null);
      }

      return resolution.promise;
    },
    [getVisitIdResolution, handleBatchSave]
  );

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    if (isSaving) return;

    const timeoutId = window.setTimeout(() => {
      handleBatchSave().catch(() => null);
    }, autoSaveDelayMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    autoSaveDelayMs,
    hasUnsavedChanges,
    isSaving,
    handleBatchSave,
    pendingChanges.addTreatments.length,
    pendingChanges.createVisits.length,
    pendingChanges.updateVisits.length,
    selectedVisitId
  ]);

  const handleDiscardChanges = useCallback(() => {
    removalPreAppliedPatientPriceDeltaRef.current = 0;

    setPendingChanges(EMPTY_PENDING);
    setSessionPriceOverridesByVisitId({});
    savingSnapshotRef.current = null;
    syncCompletedRef.current = false;
    tempIdMapRef.current.clear();
    batchSavePromiseRef.current = null;
    clearPendingVisitIdResolutions();
    const firstServerVisit = serverVisits[0];
    if (firstServerVisit && selectedVisitId?.startsWith('temp-')) {
      setSelectedVisitId(firstServerVisit.id);
    }
  }, [
    clearPendingVisitIdResolutions,
    serverVisits,
    selectedVisitId,
    patientId
  ]);

  const isSelectedVisitLocked = useMemo(
    () => isVisitEditLocked(selectedVisit),
    [selectedVisit]
  );

  const selectedVisitInvoiceStatus = useMemo(
    () => selectedVisit?.invoiceStatus ?? null,
    [selectedVisit]
  );

  return {
    patientId,
    patient: patientDetail.patient,
    visitIdFromUrl,
    initialVisitIdFromUrl: initialVisitIdFromUrlRef.current,

    visits,
    allPatientVisits,
    selectedVisitId,
    selectedVisit,
    activeDentition,
    getVisitRenderId,
    resolveVisitId,
    selectVisit: handleSelectVisit,
    createVisit: handleCreateVisit,
    updateVisit: handleUpdateVisit,
    deleteVisit: handleDeleteVisit,
    isCreatingVisit: false,
    isSelectedVisitLocked,
    selectedVisitInvoiceStatus,
    isVisitLocked: isVisitEditLocked,

    selectedToothNumber,
    selectTooth: handleSelectTooth,
    toothTreatmentMap,

    treatmentsCatalog,
    isTreatmentsCatalogEmpty,
    filteredCatalog,
    catalogSearch,
    setCatalogSearch,
    isCatalogFiltering,

    toothHistory,
    filteredToothHistory,

    priceOverrides,
    priceOverrideDialog,
    setPriceOverride: handleSetPriceOverride,
    openPriceOverrideDialog,
    closePriceOverrideDialog,

    addTreatmentToTooth: handleAddTreatmentToTooth,
    removeToothTreatment: handleRemoveToothTreatment,
    updateToothTreatmentPrice: handleUpdateToothTreatmentPrice,

    addStockItem: handleAddStockItem,
    removeStockItem: handleRemoveStockItem,
    updateStockItemQuantity: handleUpdateStockItemQuantity,

    dentistOptions,
    defaultDentistId,
    defaultBranchId,
    branchOptions,
    setVisitFilters,

    pendingChanges,
    hasUnsavedChanges,
    batchSave: handleBatchSave,
    discardChanges: handleDiscardChanges,
    isSaving,

    isLoading: visitsQuery.isLoading || toothHistoryQuery.isLoading,
    isVisitsLoading: visitsQuery.isLoading
  };
}
