import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  getRecordId,
  isRecord,
  setQueryDataWithOptionalOptimisticRollback,
  updateMatchingConvexQueryData
} from '@/lib/convex/cache-updates';
import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import type {
  CreateFamilyRequest,
  FamilyListItem,
  FamilyListResponse,
  FamilyMember,
  FamilyResponse,
  ManageFamilyMembersRequest,
  RemoveFamilyMemberRequest,
  UpdateFamilyRequest
} from '@/lib/convex/data/families/types';
import { applyOptimisticPatientFamilyUpdate } from '@/lib/convex/data/patients/optimistics';
import type {
  PatientFamilySummary,
  PatientResponse
} from '@/lib/convex/data/patients/types';
import { selectNextFamilyHeadPatientId } from '@naab/shared/family-head';
import { type QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const FAMILY_LIST_QUERY_NAME = getFunctionName(convexApi.families.list);
const OPTIMISTIC_FAMILY_ID_PREFIX = 'optimistic-family:';

interface OptimisticFamilyCreateSnapshot {
  optimisticFamily: FamilyResponse;
  rollback: () => void;
}

function combineRollbacks(rollbacks: Array<(() => void) | null>): () => void {
  const activeRollbacks = rollbacks.filter(
    (rollback): rollback is () => void => !!rollback
  );

  return () => {
    for (let index = activeRollbacks.length - 1; index >= 0; index -= 1) {
      activeRollbacks[index]?.();
    }
  };
}

function uniqueIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  for (const id of ids) {
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    ordered.push(id);
  }

  return ordered;
}

function normalizeManageMemberIds(body: ManageFamilyMembersRequest): string[] {
  const ids = uniqueIds(body.memberPatientIds.map(String));
  const headPatientId = body.headPatientId ? String(body.headPatientId) : null;

  if (headPatientId && !ids.includes(headPatientId)) {
    ids.push(headPatientId);
  }

  return ids;
}

function getCachedFamilyDetail(
  queryClient: QueryClient,
  familyId: string
): FamilyResponse | undefined {
  return queryClient.getQueryData<FamilyResponse>(
    familyQueries.detail(familyId).queryKey
  );
}

function getCachedFamilyFromLists(
  queryClient: QueryClient,
  familyId: string
): FamilyListItem | undefined {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      query.queryKey[0] === 'convexQuery' &&
      query.queryKey[1] === FAMILY_LIST_QUERY_NAME
  });

  for (const query of queries) {
    const value = query.state.data;
    if (!isRecord(value) || !Array.isArray(value.data)) {
      continue;
    }

    const family = value.data.find(
      (item): item is FamilyListItem =>
        isRecord(item) && getRecordId(item) === familyId
    );
    if (family) {
      return family;
    }
  }

  return undefined;
}

function getCachedFamily(
  queryClient: QueryClient,
  familyId: string
): FamilyResponse | FamilyListItem | undefined {
  return (
    getCachedFamilyDetail(queryClient, familyId) ??
    getCachedFamilyFromLists(queryClient, familyId)
  );
}

function toPatientFamilySummary(
  family: FamilyResponse | FamilyListItem | undefined,
  familyId: string
): PatientFamilySummary {
  return {
    id: familyId as PatientFamilySummary['id'],
    name: family?.name ?? null
  };
}

function isFamilyResponse(value: unknown): value is FamilyResponse {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    Array.isArray(value.members) &&
    isRecord(value.stats)
  );
}

function isPatientLikeRecord(value: unknown): value is PatientResponse {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.fullName === 'string' &&
    typeof value.totalInvoiced === 'number' &&
    typeof value.totalPaid === 'number' &&
    typeof value.totalUnpaid === 'number' &&
    typeof value.balance === 'number' &&
    typeof value.visitCount === 'number'
  );
}

function findPatientInValue(
  value: unknown,
  patientId: string,
  depth = 0
): PatientResponse | null {
  if (depth > 5) {
    return null;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const result = findPatientInValue(item, patientId, depth + 1);
      if (result) {
        return result;
      }
    }

    return null;
  }

  if (!isRecord(value)) {
    return null;
  }

  if (getRecordId(value) === patientId && isPatientLikeRecord(value)) {
    return value;
  }

  for (const child of Object.values(value)) {
    const result = findPatientInValue(child, patientId, depth + 1);
    if (result) {
      return result;
    }
  }

  return null;
}

function findCachedPatient(
  queryClient: QueryClient,
  patientId: string
): PatientResponse | null {
  const queries = queryClient.getQueryCache().findAll();

  for (const query of queries) {
    const result = findPatientInValue(query.state.data, patientId);
    if (result) {
      return result;
    }
  }

  return null;
}

function toFamilyMemberFromPatient(
  patient: PatientResponse | null,
  patientId: string,
  isHead: boolean
): FamilyMember {
  const timestamp = new Date().toISOString();

  return {
    id: patientId as FamilyMember['id'],
    customId: patient?.customId ?? null,
    fullName: patient?.fullName ?? '',
    phone: patient?.phone ?? null,
    email: patient?.email ?? null,
    photoUrl: patient?.photoUrl ?? null,
    totalInvoiced: patient?.totalInvoiced ?? 0,
    totalPaid: patient?.totalPaid ?? 0,
    totalUnpaid: patient?.totalUnpaid ?? 0,
    balance: patient?.balance ?? 0,
    availableBalance: patient?.availableBalance ?? 0,
    visitCount: patient?.visitCount ?? 0,
    lastVisitAt: patient?.lastVisitAt ?? null,
    isHead,
    createdAt: patient?.createdAt ?? timestamp,
    updatedAt: timestamp
  };
}

function getHeadPatientName(
  members: FamilyMember[],
  headPatientId: string | null
): string | null {
  if (!headPatientId) {
    return null;
  }

  return (
    members.find((member) => String(member.id) === headPatientId)?.fullName ??
    null
  );
}

function resolveOptimisticFamilyHeadPatientId(
  queryClient: QueryClient,
  currentMembers: FamilyMember[],
  memberPatientIds: string[],
  preferredHeadPatientId: string | null
): string | null {
  if (
    preferredHeadPatientId !== null &&
    memberPatientIds.includes(preferredHeadPatientId)
  ) {
    return preferredHeadPatientId;
  }

  const currentById = new Map(
    currentMembers.map((member) => [String(member.id), member])
  );

  return selectNextFamilyHeadPatientId(
    memberPatientIds.map((patientId) => {
      const current = currentById.get(patientId);
      const cached = current ? null : findCachedPatient(queryClient, patientId);

      return {
        id: patientId,
        fullName: current?.fullName ?? cached?.fullName ?? ''
      };
    })
  );
}

function resolveHeadAfterMemberRemoval(
  members: FamilyMember[],
  currentHeadPatientId: string | null,
  removedPatientIds: Set<string>
): string | null {
  if (
    currentHeadPatientId !== null &&
    !removedPatientIds.has(currentHeadPatientId)
  ) {
    return currentHeadPatientId;
  }

  return selectNextFamilyHeadPatientId(
    members
      .filter((member) => !removedPatientIds.has(String(member.id)))
      .map((member) => ({
        id: String(member.id),
        fullName: member.fullName
      }))
  );
}

function buildStats(
  members: FamilyMember[],
  previous: FamilyResponse['stats']
): FamilyResponse['stats'] {
  const totals = members.reduce(
    (stats, member) => ({
      totalInvoiced: stats.totalInvoiced + member.totalInvoiced,
      totalPaid: stats.totalPaid + member.totalPaid,
      totalUnpaid: stats.totalUnpaid + Math.max(member.totalUnpaid, 0),
      balance: stats.balance + member.balance,
      availableBalance:
        stats.availableBalance + Math.max(member.availableBalance, 0),
      visitCount: stats.visitCount + member.visitCount,
      lastVisitAt:
        member.lastVisitAt &&
        (!stats.lastVisitAt || member.lastVisitAt > stats.lastVisitAt)
          ? member.lastVisitAt
          : stats.lastVisitAt
    }),
    {
      totalInvoiced: 0,
      totalPaid: 0,
      totalUnpaid: 0,
      balance: 0,
      availableBalance: 0,
      visitCount: 0,
      lastVisitAt: null as string | null
    }
  );

  return {
    ...previous,
    memberCount: members.length,
    totalInvoiced: totals.totalInvoiced,
    totalPaid: totals.totalPaid,
    totalUnpaid: totals.totalUnpaid,
    balance: totals.balance,
    availableBalance: totals.availableBalance,
    visitCount: totals.visitCount,
    lastVisitAt: totals.lastVisitAt
  };
}

function buildMembers(
  queryClient: QueryClient,
  currentMembers: FamilyMember[],
  memberPatientIds: string[],
  headPatientId: string | null
): FamilyMember[] {
  const currentById = new Map(
    currentMembers.map((member) => [String(member.id), member])
  );

  return memberPatientIds.map((patientId) => {
    const current = currentById.get(patientId);
    const isHead = patientId === headPatientId;

    if (current) {
      return { ...current, isHead, updatedAt: new Date().toISOString() };
    }

    return toFamilyMemberFromPatient(
      findCachedPatient(queryClient, patientId),
      patientId,
      isHead
    );
  });
}

function updateFamilyDetail(
  queryClient: QueryClient,
  familyId: string,
  updater: (previous: FamilyResponse | undefined) => FamilyResponse | undefined,
  rollbacks: OptimisticCacheRollback[]
): void {
  setQueryDataWithOptionalOptimisticRollback(
    queryClient,
    familyQueries.detail(familyId).queryKey,
    updater,
    rollbacks
  );
}

function updateFamilyLists(
  queryClient: QueryClient,
  updater: (
    family: FamilyListItem,
    previous: FamilyListResponse
  ) => FamilyListItem,
  rollbacks: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryData<FamilyListResponse>(
    queryClient,
    FAMILY_LIST_QUERY_NAME,
    (previous) => {
      if (!previous) {
        return previous;
      }

      let didChange = false;
      const data = previous.data.map((family) => {
        const next = updater(family, previous);
        if (next !== family) {
          didChange = true;
        }

        return next;
      });

      return didChange ? { ...previous, data } : previous;
    },
    rollbacks
  );
}

function createEmptyStats(): FamilyResponse['stats'] {
  return {
    memberCount: 0,
    totalInvoiced: 0,
    totalPaid: 0,
    totalUnpaid: 0,
    balance: 0,
    availableBalance: 0,
    visitCount: 0,
    upcomingVisitCount: 0,
    lastVisitAt: null
  };
}

function toFamilyListItem(family: FamilyResponse): FamilyListItem {
  return {
    id: family.id,
    name: family.name,
    headPatientId: family.headPatientId,
    headPatientName: family.headPatientName,
    color: family.color,
    organizationId: family.organizationId,
    memberCount: family.memberCount,
    createdAt: family.createdAt,
    updatedAt: family.updatedAt
  };
}

function upsertFamilyInLists(
  queryClient: QueryClient,
  family: FamilyResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const listItem = toFamilyListItem(family);

  updateMatchingConvexQueryData<FamilyListResponse>(
    queryClient,
    FAMILY_LIST_QUERY_NAME,
    (previous) => {
      if (!previous) {
        return previous;
      }

      const existingIndex = previous.data.findIndex(
        (item) => String(item.id) === String(family.id)
      );
      const data =
        existingIndex === -1
          ? [listItem, ...previous.data]
          : previous.data.map((item) =>
              String(item.id) === String(family.id) ? listItem : item
            );

      return {
        ...previous,
        data,
        meta:
          existingIndex === -1 && isRecord(previous.meta)
            ? {
                ...previous.meta,
                total:
                  typeof previous.meta.total === 'number'
                    ? previous.meta.total + 1
                    : previous.meta.total
              }
            : previous.meta
      };
    },
    rollbacks
  );
}

export function syncFamilyToCache(
  queryClient: QueryClient,
  family: unknown
): void {
  if (!isFamilyResponse(family)) {
    return;
  }

  queryClient.setQueryData(familyQueries.detail(family.id).queryKey, family);
  upsertFamilyInLists(queryClient, family);

  for (const member of family.members) {
    applyOptimisticPatientFamilyUpdate(
      queryClient,
      String(member.id),
      toPatientFamilySummary(family, family.id),
      { syncFamily: false }
    );
  }
}

export function applyOptimisticFamilyCreate(
  queryClient: QueryClient,
  body: CreateFamilyRequest
): OptimisticFamilyCreateSnapshot {
  const timestamp = new Date().toISOString();
  const familyId = createOptimisticId(OPTIMISTIC_FAMILY_ID_PREFIX);
  const headPatientId = body.headPatientId ? String(body.headPatientId) : null;
  const members = headPatientId
    ? [
        toFamilyMemberFromPatient(
          findCachedPatient(queryClient, headPatientId),
          headPatientId,
          true
        )
      ]
    : [];
  const family: FamilyResponse = {
    id: familyId as FamilyResponse['id'],
    name: body.name?.trim() || 'Untitled family',
    headPatientId: headPatientId as FamilyResponse['headPatientId'],
    headPatientName: getHeadPatientName(members, headPatientId),
    color: '#3b82f6',
    organizationId: '' as FamilyResponse['organizationId'],
    memberCount: members.length,
    members,
    stats: buildStats(members, createEmptyStats()),
    createdAt: timestamp,
    updatedAt: timestamp
  };
  const rollbacks: OptimisticCacheRollback[] = [];

  upsertFamilyInLists(queryClient, family, rollbacks);
  const patientRollbacks = members.map((member) =>
    applyOptimisticPatientFamilyUpdate(
      queryClient,
      String(member.id),
      toPatientFamilySummary(family, familyId),
      { syncFamily: false }
    )
  );
  const snapshot = createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticFamily: family
  });

  return {
    optimisticFamily: family,
    rollback: combineRollbacks([snapshot.rollback, ...patientRollbacks])
  };
}

export function replaceOptimisticFamilyCreate(
  queryClient: QueryClient,
  snapshot: OptimisticFamilyCreateSnapshot,
  family: unknown
): void {
  snapshot.rollback();
  syncFamilyToCache(queryClient, family);
}

export function removeFamilyFromCache(
  queryClient: QueryClient,
  familyId: string
): void {
  queryClient.setQueryData(familyQueries.detail(familyId).queryKey, undefined);
  updateMatchingConvexQueryData<FamilyListResponse>(
    queryClient,
    FAMILY_LIST_QUERY_NAME,
    (previous) => {
      if (!previous) {
        return previous;
      }

      const data = previous.data.filter(
        (family) => String(family.id) !== familyId
      );
      if (data.length === previous.data.length) {
        return previous;
      }

      return {
        ...previous,
        data,
        meta: isRecord(previous.meta)
          ? {
              ...previous.meta,
              total:
                typeof previous.meta.total === 'number'
                  ? Math.max(0, previous.meta.total - 1)
                  : previous.meta.total
            }
          : previous.meta
      };
    }
  );
}

function applyFamilyMembershipPatch(
  queryClient: QueryClient,
  familyId: string,
  memberPatientIds: string[],
  headPatientId: string | null,
  rollbacks: OptimisticCacheRollback[]
): FamilyMember[] {
  const family = getCachedFamily(queryClient, familyId);
  const currentMembers =
    getCachedFamilyDetail(queryClient, familyId)?.members ?? [];
  const members = buildMembers(
    queryClient,
    currentMembers,
    memberPatientIds,
    headPatientId
  );
  const headPatientName = getHeadPatientName(members, headPatientId);
  const updatedAt = new Date().toISOString();

  updateFamilyDetail(
    queryClient,
    familyId,
    (previous) => {
      if (!previous) {
        return previous;
      }

      return {
        ...previous,
        headPatientId: headPatientId as FamilyResponse['headPatientId'],
        headPatientName,
        memberCount: members.length,
        members,
        stats: buildStats(members, previous.stats),
        updatedAt
      };
    },
    rollbacks
  );

  updateFamilyLists(
    queryClient,
    (listFamily) => {
      if (String(listFamily.id) !== familyId) {
        return listFamily;
      }

      return {
        ...listFamily,
        name: family?.name ?? listFamily.name,
        headPatientId: headPatientId as FamilyListItem['headPatientId'],
        headPatientName,
        memberCount: members.length,
        updatedAt
      };
    },
    rollbacks
  );

  return members;
}

function removePatientsFromFamilyCaches(
  queryClient: QueryClient,
  familyId: string,
  patientIds: Set<string>,
  rollbacks: OptimisticCacheRollback[]
): void {
  if (patientIds.size === 0) {
    return;
  }

  const currentDetail = getCachedFamilyDetail(queryClient, familyId);
  const currentHeadPatientId = currentDetail?.headPatientId
    ? String(currentDetail.headPatientId)
    : null;
  const nextMembers =
    currentDetail?.members.filter(
      (member) => !patientIds.has(String(member.id))
    ) ?? [];
  const nextHeadPatientId = resolveHeadAfterMemberRemoval(
    currentDetail?.members ?? [],
    currentHeadPatientId,
    patientIds
  );

  updateFamilyDetail(
    queryClient,
    familyId,
    (previous) => {
      if (!previous) {
        return previous;
      }

      const members = previous.members.filter(
        (member) => !patientIds.has(String(member.id))
      );
      const headPatientId = resolveHeadAfterMemberRemoval(
        previous.members,
        previous.headPatientId ? String(previous.headPatientId) : null,
        patientIds
      );

      return {
        ...previous,
        headPatientId: headPatientId as FamilyResponse['headPatientId'],
        headPatientName: getHeadPatientName(members, headPatientId),
        memberCount: members.length,
        members: members.map((member) => ({
          ...member,
          isHead: String(member.id) === String(headPatientId)
        })),
        stats: buildStats(members, previous.stats),
        updatedAt: new Date().toISOString()
      };
    },
    rollbacks
  );

  updateFamilyLists(
    queryClient,
    (family) => {
      if (String(family.id) !== familyId) {
        return family;
      }

      const removedCount = currentDetail
        ? currentDetail.members.filter((member) =>
            patientIds.has(String(member.id))
          ).length
        : patientIds.size;

      return {
        ...family,
        headPatientId: currentDetail
          ? (nextHeadPatientId as FamilyListItem['headPatientId'])
          : family.headPatientId,
        headPatientName: currentDetail
          ? getHeadPatientName(nextMembers, nextHeadPatientId)
          : family.headPatientName,
        memberCount: Math.max(0, family.memberCount - removedCount),
        updatedAt: new Date().toISOString()
      };
    },
    rollbacks
  );
}

function addPatientToFamilyCaches(
  queryClient: QueryClient,
  familyId: string,
  patientId: string,
  rollbacks: OptimisticCacheRollback[]
): void {
  const currentDetail = getCachedFamilyDetail(queryClient, familyId);
  const family = getCachedFamily(queryClient, familyId);

  if (currentDetail) {
    const memberPatientIds = uniqueIds([
      ...currentDetail.members.map((member) => String(member.id)),
      patientId
    ]);
    const preferredHeadPatientId = currentDetail.headPatientId
      ? String(currentDetail.headPatientId)
      : null;
    const headPatientId = resolveOptimisticFamilyHeadPatientId(
      queryClient,
      currentDetail.members,
      memberPatientIds,
      preferredHeadPatientId
    );

    applyFamilyMembershipPatch(
      queryClient,
      familyId,
      memberPatientIds,
      headPatientId,
      rollbacks
    );

    return;
  }

  updateFamilyLists(
    queryClient,
    (listFamily) => {
      if (String(listFamily.id) !== familyId) {
        return listFamily;
      }

      return {
        ...listFamily,
        name: family?.name ?? listFamily.name,
        memberCount: listFamily.memberCount + 1,
        updatedAt: new Date().toISOString()
      };
    },
    rollbacks
  );
}

function applyPatientFamilyPatches(
  queryClient: QueryClient,
  familyId: string,
  family: FamilyResponse | FamilyListItem | undefined,
  memberPatientIds: string[],
  removedPatientIds: string[]
): Array<(() => void) | null> {
  const patientFamily = toPatientFamilySummary(family, familyId);
  const rollbacks: Array<(() => void) | null> = [];

  for (const patientId of memberPatientIds) {
    rollbacks.push(
      applyOptimisticPatientFamilyUpdate(
        queryClient,
        patientId,
        patientFamily,
        {
          syncFamily: false
        }
      )
    );
  }

  for (const patientId of removedPatientIds) {
    rollbacks.push(
      applyOptimisticPatientFamilyUpdate(queryClient, patientId, null, {
        syncFamily: false
      })
    );
  }

  return rollbacks;
}

export function applyOptimisticManageFamilyMembers(
  queryClient: QueryClient,
  familyId: string,
  body: ManageFamilyMembersRequest
): (() => void) | null {
  const rollbacks: OptimisticCacheRollback[] = [];
  const currentDetail = getCachedFamilyDetail(queryClient, familyId);
  const currentIds = new Set(
    (currentDetail?.members ?? []).map((member) => String(member.id))
  );
  const memberPatientIds = normalizeManageMemberIds(body);
  const memberPatientIdSet = new Set(memberPatientIds);
  const preferredHeadPatientId =
    body.headPatientId === undefined
      ? currentDetail?.headPatientId
        ? String(currentDetail.headPatientId)
        : null
      : body.headPatientId
        ? String(body.headPatientId)
        : null;
  const headPatientId = resolveOptimisticFamilyHeadPatientId(
    queryClient,
    currentDetail?.members ?? [],
    memberPatientIds,
    preferredHeadPatientId
  );
  const removedPatientIds = [...currentIds].filter(
    (patientId) => !memberPatientIdSet.has(patientId)
  );
  const previousFamilyIdsByPatient = new Map<string, string>();

  for (const patientId of memberPatientIds) {
    const patient = findCachedPatient(queryClient, patientId);
    const previousFamilyId =
      isRecord(patient) && typeof patient.familyId === 'string'
        ? patient.familyId
        : null;

    if (previousFamilyId && previousFamilyId !== familyId) {
      previousFamilyIdsByPatient.set(patientId, previousFamilyId);
    }
  }

  const members = applyFamilyMembershipPatch(
    queryClient,
    familyId,
    memberPatientIds,
    headPatientId,
    rollbacks
  );

  for (const [patientId, previousFamilyId] of previousFamilyIdsByPatient) {
    removePatientsFromFamilyCaches(
      queryClient,
      previousFamilyId,
      new Set([patientId]),
      rollbacks
    );
  }

  const family = {
    ...(getCachedFamily(queryClient, familyId) ?? {}),
    id: familyId,
    name: getCachedFamily(queryClient, familyId)?.name ?? null,
    memberCount: members.length
  } as FamilyResponse | FamilyListItem;
  const patientRollbacks = applyPatientFamilyPatches(
    queryClient,
    familyId,
    family,
    memberPatientIds,
    removedPatientIds
  );
  const familyRollback = createOptimisticCacheRollback(queryClient, rollbacks);

  return combineRollbacks([familyRollback, ...patientRollbacks]);
}

export function applyOptimisticRemoveFamilyMember(
  queryClient: QueryClient,
  familyId: string,
  body: RemoveFamilyMemberRequest
): (() => void) | null {
  const currentMembers =
    getCachedFamilyDetail(queryClient, familyId)?.members ?? [];
  const memberPatientIds = currentMembers
    .map((member) => String(member.id))
    .filter((patientId) => patientId !== String(body.patientId));

  return applyOptimisticManageFamilyMembers(queryClient, familyId, {
    memberPatientIds
  });
}

export function applyOptimisticFamilyMembersUpdate(
  queryClient: QueryClient,
  familyId: string,
  body: ManageFamilyMembersRequest
): (() => void) | null {
  return applyOptimisticManageFamilyMembers(queryClient, familyId, body);
}

export function applyOptimisticFamilyMemberRemove(
  queryClient: QueryClient,
  familyId: string,
  patientId: RemoveFamilyMemberRequest['patientId']
): (() => void) | null {
  return applyOptimisticRemoveFamilyMember(queryClient, familyId, {
    patientId
  });
}

export function applyOptimisticPatientFamilyChange(
  queryClient: QueryClient,
  patientId: string,
  nextFamilyId: string | null | undefined
): (() => void) | null {
  const patient = findCachedPatient(queryClient, patientId);
  const previousFamilyId =
    isRecord(patient) && typeof patient.familyId === 'string'
      ? patient.familyId
      : null;
  const normalizedNextFamilyId = nextFamilyId ? String(nextFamilyId) : null;

  if (previousFamilyId === normalizedNextFamilyId) {
    return null;
  }

  const rollbacks: OptimisticCacheRollback[] = [];

  if (previousFamilyId) {
    removePatientsFromFamilyCaches(
      queryClient,
      previousFamilyId,
      new Set([patientId]),
      rollbacks
    );
  }

  if (normalizedNextFamilyId) {
    addPatientToFamilyCaches(
      queryClient,
      normalizedNextFamilyId,
      patientId,
      rollbacks
    );
  }

  return rollbacks.length > 0
    ? createOptimisticCacheRollback(queryClient, rollbacks)
    : null;
}

export function applyOptimisticFamilyUpdate(
  queryClient: QueryClient,
  familyId: string,
  body: UpdateFamilyRequest
): (() => void) | null {
  const rollbacks: OptimisticCacheRollback[] = [];
  const family = getCachedFamily(queryClient, familyId);
  const previousMembers =
    getCachedFamilyDetail(queryClient, familyId)?.members ?? [];
  const headPatientId =
    body.headPatientId !== undefined
      ? body.headPatientId
        ? String(body.headPatientId)
        : null
      : family?.headPatientId
        ? String(family.headPatientId)
        : null;
  const memberPatientIds = uniqueIds([
    ...previousMembers.map((member) => String(member.id)),
    ...(headPatientId ? [headPatientId] : [])
  ]);
  const members = buildMembers(
    queryClient,
    previousMembers,
    memberPatientIds,
    headPatientId
  );
  const nextName = body.name?.trim() || family?.name;
  const updatedAt = new Date().toISOString();

  updateFamilyDetail(
    queryClient,
    familyId,
    (previous) => {
      if (!previous) {
        return previous;
      }

      return {
        ...previous,
        ...(nextName ? { name: nextName } : {}),
        headPatientId: headPatientId as FamilyResponse['headPatientId'],
        headPatientName: getHeadPatientName(members, headPatientId),
        memberCount: members.length,
        members,
        stats: buildStats(members, previous.stats),
        updatedAt
      };
    },
    rollbacks
  );

  updateFamilyLists(
    queryClient,
    (listFamily) => {
      if (String(listFamily.id) !== familyId) {
        return listFamily;
      }

      return {
        ...listFamily,
        ...(nextName ? { name: nextName } : {}),
        headPatientId: headPatientId as FamilyListItem['headPatientId'],
        headPatientName: getHeadPatientName(members, headPatientId),
        memberCount: members.length,
        updatedAt
      };
    },
    rollbacks
  );

  const familyRollback = createOptimisticCacheRollback(queryClient, rollbacks);
  const patientFamily = toPatientFamilySummary(
    { ...(family ?? {}), id: familyId, name: nextName ?? null } as
      | FamilyResponse
      | FamilyListItem,
    familyId
  );
  const patientRollbacks = memberPatientIds.map((patientId) =>
    applyOptimisticPatientFamilyUpdate(queryClient, patientId, patientFamily, {
      syncFamily: false
    })
  );

  return combineRollbacks([familyRollback, ...patientRollbacks]);
}

export function applyOptimisticFamilyDelete(
  queryClient: QueryClient,
  familyId: string
): (() => void) | null {
  const rollbacks: OptimisticCacheRollback[] = [];
  const members = getCachedFamilyDetail(queryClient, familyId)?.members ?? [];

  updateFamilyDetail(queryClient, familyId, () => undefined, rollbacks);
  updateMatchingConvexQueryData<FamilyListResponse>(
    queryClient,
    FAMILY_LIST_QUERY_NAME,
    (previous) => {
      if (!previous) {
        return previous;
      }

      const data = previous.data.filter(
        (family) => String(family.id) !== familyId
      );
      if (data.length === previous.data.length) {
        return previous;
      }

      return {
        ...previous,
        data,
        meta: isRecord(previous.meta)
          ? {
              ...previous.meta,
              total:
                typeof previous.meta.total === 'number'
                  ? Math.max(0, previous.meta.total - 1)
                  : previous.meta.total
            }
          : previous.meta
      };
    },
    rollbacks
  );

  const familyRollback = createOptimisticCacheRollback(queryClient, rollbacks);
  const patientRollbacks = members.map((member) =>
    applyOptimisticPatientFamilyUpdate(queryClient, String(member.id), null, {
      syncFamily: false
    })
  );

  return combineRollbacks([familyRollback, ...patientRollbacks]);
}
