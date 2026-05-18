import { v } from "convex/values";
import { selectNextFamilyHeadPatientId } from "@naab/shared/family-head";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import {
  buildMeta,
  clampLimit,
  clampPage,
  compareStrings,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type BackendFilterNode,
  type BackendFilterRule,
  type ListMeta,
  type SortOrder,
} from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { now } from "./model/clinical/common";
import { cascadeDeleteFamily } from "./model/cascade/families";
import { requireFamily, requirePatient } from "./model/clinical/records";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";
import {
  buildWindowedMeta,
  pageWindowOffset,
  pageWindowReadLimit,
} from "./lib/pagination";

type FamilyReadCtx = Pick<QueryCtx | MutationCtx, "db">;
type FamilySortBy = "name" | "headPatientName" | "memberCount";

interface FamilyMemberDto {
  id: Id<"patients">;
  customId: string | null;
  fullName: string;
  phone: string | null;
  email: string | null;
  photoUrl: string | null;
  totalInvoiced: number;
  totalPaid: number;
  totalUnpaid: number;
  balance: number;
  availableBalance: number;
  visitCount: number;
  lastVisitAt: string | null;
  isHead: boolean;
  createdAt: string;
  updatedAt: string;
}

interface FamilyStatsDto {
  memberCount: number;
  totalInvoiced: number;
  totalPaid: number;
  totalUnpaid: number;
  balance: number;
  availableBalance: number;
  visitCount: number;
  upcomingVisitCount: number;
  lastVisitAt: string | null;
}

interface FamilyDto {
  id: Id<"families">;
  name: string;
  headPatientId: Id<"patients"> | null;
  headPatientName: string | null;
  color: string;
  organizationId: Id<"clinics">;
  memberCount: number;
  members?: FamilyMemberDto[];
  createdAt: string;
  updatedAt: string;
}

interface FamilyDetailDto extends Omit<FamilyDto, "members"> {
  members: FamilyMemberDto[];
  stats: FamilyStatsDto;
}

interface FamilyListResponse {
  data: FamilyDto[];
  meta: ListMeta;
}

interface FamilyListRow {
  family: Doc<"families">;
  name: string;
  headPatientId: Id<"patients"> | null;
  headPatientName: string | null;
  members: Doc<"patients">[];
  familyTotalUnpaid: number;
  upcomingVisitCount: number;
}

const familySortByValidator = v.union(
  v.literal("name"),
  v.literal("headPatientName"),
  v.literal("memberCount"),
);

const FAMILY_COLOR_HEX_VALUES = [
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#f43f5e",
  "#f59e0b",
  "#06b6d4",
  "#d946ef",
  "#f97316",
  "#14b8a6",
  "#6366f1",
] as const;

function normalizeFamilyName(name: string | undefined): string {
  const trimmed = name?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : "Untitled family";
}

function generateFamilyColor(): string {
  const bytes = new Uint8Array(1);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    bytes[0] = Math.floor(Math.random() * 256);
  }

  return (
    FAMILY_COLOR_HEX_VALUES[(bytes[0] ?? 0) % FAMILY_COLOR_HEX_VALUES.length] ??
    FAMILY_COLOR_HEX_VALUES[0]
  );
}

function getFallbackFamilyColor(familyId: Id<"families">): string {
  let hash = 0;
  for (let i = 0; i < familyId.length; i += 1) {
    hash = (hash * 31 + familyId.charCodeAt(i)) >>> 0;
  }

  return (
    FAMILY_COLOR_HEX_VALUES[hash % FAMILY_COLOR_HEX_VALUES.length] ??
    FAMILY_COLOR_HEX_VALUES[0]
  );
}

function uniqueIds<TId extends string>(ids: TId[]): TId[] {
  const seen = new Set<TId>();
  const ordered: TId[] = [];

  for (const id of ids) {
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    ordered.push(id);
  }

  return ordered;
}

function toIsoString(timestamp: number | undefined): string | null {
  return typeof timestamp === "number"
    ? new Date(timestamp).toISOString()
    : null;
}

function getLatestTimestamp(
  left: number | undefined,
  right: number | undefined,
): number | undefined {
  if (left === undefined) {
    return right;
  }
  if (right === undefined) {
    return left;
  }

  return Math.max(left, right);
}

function toFamilyMemberDto(
  family: Doc<"families">,
  member: Doc<"patients">,
): FamilyMemberDto {
  return {
    id: member._id,
    customId: member.customId ?? null,
    fullName: member.fullName,
    phone: member.phone ?? null,
    email: member.email ?? null,
    photoUrl: member.photoUrl ?? null,
    totalInvoiced: member.totalInvoiced,
    totalPaid: member.totalPaid,
    totalUnpaid: member.totalUnpaid,
    balance: member.balance,
    availableBalance: Math.max(member.balance, 0),
    visitCount: member.visitCount,
    lastVisitAt: toIsoString(member.lastVisitAt),
    isHead: member._id === family.headPatientId,
    createdAt: new Date(member.createdAt).toISOString(),
    updatedAt: new Date(member.updatedAt).toISOString(),
  };
}

function buildFamilyStats(
  liveMembers: Doc<"patients">[],
  upcomingVisitCount: number,
): FamilyStatsDto {
  let lastVisitAt: number | undefined;

  const totals = liveMembers.reduce(
    (stats, member) => {
      lastVisitAt = getLatestTimestamp(lastVisitAt, member.lastVisitAt);

      return {
        totalInvoiced: stats.totalInvoiced + member.totalInvoiced,
        totalPaid: stats.totalPaid + member.totalPaid,
        totalUnpaid: stats.totalUnpaid + Math.max(member.totalUnpaid, 0),
        balance: stats.balance + member.balance,
        availableBalance: stats.availableBalance + Math.max(member.balance, 0),
        visitCount: stats.visitCount + member.visitCount,
      };
    },
    {
      totalInvoiced: 0,
      totalPaid: 0,
      totalUnpaid: 0,
      balance: 0,
      availableBalance: 0,
      visitCount: 0,
    },
  );

  return {
    memberCount: liveMembers.length,
    ...totals,
    upcomingVisitCount,
    lastVisitAt: toIsoString(lastVisitAt),
  };
}

function toFamilyDto(
  family: Doc<"families">,
  liveMembers: Doc<"patients">[],
): FamilyDto {
  const headPatientId = family.headPatientId ?? null;
  const headPatientName =
    headPatientId === null
      ? null
      : (liveMembers.find((member) => member._id === headPatientId)?.fullName ??
        null);

  return {
    id: family._id,
    name: normalizeFamilyName(family.name),
    headPatientId,
    headPatientName,
    color: family.color ?? getFallbackFamilyColor(family._id),
    organizationId: family.clinicId,
    memberCount: liveMembers.length,
    createdAt: new Date(family.createdAt).toISOString(),
    updatedAt: new Date(family.updatedAt).toISOString(),
  };
}

function toFamilyDetailDto(
  family: Doc<"families">,
  liveMembers: Doc<"patients">[],
  upcomingVisitCount: number,
): FamilyDetailDto {
  return {
    ...toFamilyDto(family, liveMembers),
    members: liveMembers.map((member) => toFamilyMemberDto(family, member)),
    stats: buildFamilyStats(liveMembers, upcomingVisitCount),
  };
}

function buildFamilyListRows(
  families: Doc<"families">[],
  patients: Doc<"patients">[],
  visits: Doc<"visits">[],
): FamilyListRow[] {
  const liveFamilies = families.filter(
    (family) => family.deletedAt === undefined,
  );
  const groupedMembers = new Map<Id<"families">, Doc<"patients">[]>();
  const familyTotalUnpaidByFamily = new Map<Id<"families">, number>();
  const familyIdByPatient = new Map<Id<"patients">, Id<"families">>();
  const upcomingVisitCountByFamily = new Map<Id<"families">, number>();
  const referenceTimestamp = Date.now();

  for (const patient of patients) {
    if (patient.deletedAt !== undefined || !patient.familyId) {
      continue;
    }

    const existing = groupedMembers.get(patient.familyId) ?? [];
    existing.push(patient);
    groupedMembers.set(patient.familyId, existing);
    familyIdByPatient.set(patient._id, patient.familyId);
    familyTotalUnpaidByFamily.set(
      patient.familyId,
      (familyTotalUnpaidByFamily.get(patient.familyId) ?? 0) +
        Math.max(patient.totalUnpaid, 0),
    );
  }

  for (const visit of visits) {
    if (
      visit.deletedAt !== undefined ||
      visit.status !== "scheduled" ||
      visit.scheduledAt === undefined ||
      visit.scheduledAt <= referenceTimestamp
    ) {
      continue;
    }

    const familyId = familyIdByPatient.get(visit.patientId);
    if (!familyId) {
      continue;
    }

    upcomingVisitCountByFamily.set(
      familyId,
      (upcomingVisitCountByFamily.get(familyId) ?? 0) + 1,
    );
  }

  return liveFamilies.map((family) => {
    const members = groupedMembers.get(family._id) ?? [];
    const headPatientId = family.headPatientId ?? null;
    const headPatientName =
      headPatientId === null
        ? null
        : (members.find((member) => member._id === headPatientId)?.fullName ??
          null);

    return {
      family,
      name: normalizeFamilyName(family.name),
      headPatientId,
      headPatientName,
      members,
      familyTotalUnpaid: familyTotalUnpaidByFamily.get(family._id) ?? 0,
      upcomingVisitCount: upcomingVisitCountByFamily.get(family._id) ?? 0,
    };
  });
}

function filterUsesField(
  node: BackendFilterNode | null,
  field: string,
): boolean {
  if (node === null) {
    return false;
  }
  if (node.kind === "rule") {
    return node.field === field;
  }

  return node.children.some((child) => filterUsesField(child, field));
}

function matchesSearch(
  row: FamilyListRow,
  search: string | undefined,
): boolean {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  if (searchTextIncludes(row.name, needle)) {
    return true;
  }
  if (searchTextIncludes(row.headPatientName, needle)) {
    return true;
  }

  return row.members.some((member) =>
    searchTextIncludes(member.fullName, needle),
  );
}

function matchesFilterRule(
  row: FamilyListRow,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "name":
      return matchesStringRule(row.name, rule.operator, rule.value);
    case "headPatientName":
      return matchesStringRule(row.headPatientName, rule.operator, rule.value);
    case "memberCount":
      return matchesNumberRule(row.members.length, rule.operator, rule.value);
    case "familyTotalUnpaid":
      return matchesNumberRule(
        row.familyTotalUnpaid,
        rule.operator,
        rule.value,
      );
    case "upcomingVisitCount":
      return matchesNumberRule(
        row.upcomingVisitCount,
        rule.operator,
        rule.value,
      );
    default:
      return true;
  }
}

function compareRows(
  left: FamilyListRow,
  right: FamilyListRow,
  sortBy: FamilySortBy | undefined,
  sortOrder: SortOrder,
): number {
  if (!sortBy) {
    return right.family.createdAt - left.family.createdAt;
  }

  switch (sortBy) {
    case "memberCount": {
      const diff = left.members.length - right.members.length;
      return sortOrder === "asc" ? diff : -diff;
    }
    case "headPatientName":
      return compareStrings(
        left.headPatientName ?? "",
        right.headPatientName ?? "",
        sortOrder,
      );
    case "name":
    default:
      return compareStrings(left.name, right.name, sortOrder);
  }
}

async function getLiveMembersForFamily(
  ctx: FamilyReadCtx,
  familyId: Id<"families">,
): Promise<Doc<"patients">[]> {
  const members = await ctx.db
    .query("patients")
    .withIndex("by_family", (query) => query.eq("familyId", familyId))
    .collect();

  return members.filter((patient) => patient.deletedAt === undefined);
}

function selectNextFamilyHeadId(
  members: Doc<"patients">[],
): Id<"patients"> | undefined {
  const nextPatientId = selectNextFamilyHeadPatientId(
    members.map((member) => ({
      id: member._id,
      fullName: member.fullName,
    })),
  );

  return nextPatientId ? (nextPatientId as Id<"patients">) : undefined;
}

async function countUpcomingVisitsForMembers(
  ctx: FamilyReadCtx,
  liveMembers: Doc<"patients">[],
): Promise<number> {
  if (liveMembers.length === 0) {
    return 0;
  }

  const referenceTimestamp = now();
  const visitsByMember = await Promise.all(
    liveMembers.map((member) =>
      ctx.db
        .query("visits")
        .withIndex("by_patient_status_scheduled_at", (query) =>
          query
            .eq("patientId", member._id)
            .eq("status", "scheduled")
            .gt("scheduledAt", referenceTimestamp),
        )
        .collect(),
    ),
  );

  return visitsByMember
    .flat()
    .filter(
      (visit) =>
        visit.deletedAt === undefined &&
        visit.scheduledAt !== undefined &&
        visit.scheduledAt > referenceTimestamp,
    ).length;
}

async function clearPriorFamilyHeadIfNeeded(
  ctx: Pick<MutationCtx, "db">,
  patient: Doc<"patients">,
  timestamp: number,
  nextFamilyId?: Id<"families">,
): Promise<void> {
  if (!patient.familyId || patient.familyId === nextFamilyId) {
    return;
  }

  const priorFamily = await ctx.db.get(patient.familyId);
  if (priorFamily?.headPatientId === patient._id) {
    const nextHeadPatientId = selectNextFamilyHeadId(
      (await getLiveMembersForFamily(ctx, priorFamily._id)).filter(
        (member) => member._id !== patient._id,
      ),
    );

    await ctx.db.patch(priorFamily._id, {
      headPatientId: nextHeadPatientId,
      updatedAt: timestamp,
    });
  }
}

async function buildFamilyMutationResponse(
  ctx: FamilyReadCtx,
  familyId: Id<"families">,
) {
  const family = await ctx.db.get(familyId);
  if (!family || family.deletedAt !== undefined) {
    return { familyId };
  }

  const members = await getLiveMembersForFamily(ctx, family._id);
  const upcomingVisitCount = await countUpcomingVisitsForMembers(ctx, members);

  return {
    ...toFamilyDetailDto(family, members, upcomingVisitCount),
    familyId: family._id,
  };
}

export const list = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    sortBy: v.optional(familySortByValidator),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args): Promise<FamilyListResponse> => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_READ);

    const page = clampPage(args.page);
    const limit = clampLimit(args.limit, 10);
    const sortOrder = args.sortOrder ?? "asc";
    const filterNode = parseFilterNode(args.filter);
    const shouldLoadVisits = filterUsesField(filterNode, "upcomingVisitCount");

    if (
      !args.search?.trim() &&
      filterNode === null &&
      args.sortBy === undefined
    ) {
      const rows = await ctx.db
        .query("families")
        .withIndex("by_clinic_deleted_created_at", (query) =>
          query.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
        )
        .order("desc")
        .take(pageWindowReadLimit(page, limit));
      const offset = pageWindowOffset(page, limit);
      const pageRows = rows.slice(offset, offset + limit);
      const membersByFamily = await Promise.all(
        pageRows.map((family) => getLiveMembersForFamily(ctx, family._id)),
      );

      return {
        data: pageRows.map((family, index) =>
          toFamilyDto(family, membersByFamily[index] ?? []),
        ),
        meta: buildWindowedMeta(rows.length, page, limit),
      };
    }

    const [families, patients, visits] = await Promise.all([
      ctx.db
        .query("families")
        .withIndex("by_clinic_deleted_created_at", (query) =>
          query.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
        )
        .collect(),
      ctx.db
        .query("patients")
        .withIndex("by_clinic_deleted_full_name", (query) =>
          query.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
        )
        .collect(),
      shouldLoadVisits
        ? ctx.db
            .query("visits")
            .withIndex("by_clinic_status_scheduled_at", (query) =>
              query
                .eq("clinicId", ctx.clinicId)
                .eq("status", "scheduled")
                .gt("scheduledAt", now()),
            )
            .collect()
        : Promise.resolve([]),
    ]);

    const rows = buildFamilyListRows(families, patients, visits);
    const filtered = rows.filter(
      (row) =>
        matchesSearch(row, args.search) &&
        matchesFilterNode(row, filterNode, matchesFilterRule),
    );
    const sorted = [...filtered].sort((left, right) =>
      compareRows(left, right, args.sortBy, sortOrder),
    );
    const offset = (page - 1) * limit;
    const pageRows = sorted.slice(offset, offset + limit);

    return {
      data: pageRows.map((row) => toFamilyDto(row.family, row.members)),
      meta: buildMeta(filtered.length, page, limit),
    };
  },
});

export const get = clinicQuery({
  args: {
    familyId: v.id("families"),
  },
  handler: async (ctx, args): Promise<FamilyDetailDto> => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_READ);
    const family = await requireFamily(ctx, ctx.clinicId, args.familyId);
    const members = await getLiveMembersForFamily(ctx, family._id);
    const upcomingVisitCount = await countUpcomingVisitsForMembers(
      ctx,
      members,
    );

    return toFamilyDetailDto(family, members, upcomingVisitCount);
  },
});

export const create = clinicMutation({
  args: {
    name: v.optional(v.string()),
    headPatientId: v.optional(v.id("patients")),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_CREATE);
    const timestamp = now();
    const familyId = await ctx.db.insert("families", {
      clinicId: ctx.clinicId,
      name: args.name?.trim() || undefined,
      headPatientId: undefined,
      color: generateFamilyColor(),
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    if (args.headPatientId) {
      const patient = await requirePatient(
        ctx,
        ctx.clinicId,
        args.headPatientId,
      );
      await clearPriorFamilyHeadIfNeeded(ctx, patient, timestamp, familyId);
      await ctx.db.patch(patient._id, {
        familyId,
        updatedAt: timestamp,
      });
      await ctx.db.patch(familyId, {
        headPatientId: patient._id,
        updatedAt: timestamp,
      });
    }

    return await buildFamilyMutationResponse(ctx, familyId);
  },
});

export const update = clinicMutation({
  args: {
    familyId: v.id("families"),
    name: v.optional(v.string()),
    headPatientId: v.optional(v.union(v.id("patients"), v.null())),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_UPDATE);
    const family = await requireFamily(ctx, ctx.clinicId, args.familyId);
    const timestamp = now();
    let nextHeadPatientId = family.headPatientId;

    if (args.headPatientId !== undefined) {
      if (args.headPatientId === null) {
        nextHeadPatientId = undefined;
      } else {
        const patient = await requirePatient(
          ctx,
          ctx.clinicId,
          args.headPatientId,
        );
        await clearPriorFamilyHeadIfNeeded(ctx, patient, timestamp, family._id);
        if (patient.familyId !== family._id) {
          await ctx.db.patch(patient._id, {
            familyId: family._id,
            updatedAt: timestamp,
          });
        }
        nextHeadPatientId = patient._id;
      }
    }

    await ctx.db.patch(family._id, {
      ...(args.name !== undefined
        ? { name: args.name.trim() || undefined }
        : {}),
      headPatientId: nextHeadPatientId,
      updatedAt: timestamp,
    });

    return await buildFamilyMutationResponse(ctx, family._id);
  },
});

export const manageMembers = clinicMutation({
  args: {
    familyId: v.id("families"),
    memberPatientIds: v.array(v.id("patients")),
    headPatientId: v.optional(v.union(v.id("patients"), v.null())),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
    const family = await requireFamily(ctx, ctx.clinicId, args.familyId);
    const timestamp = now();
    const memberPatientIds = uniqueIds(args.memberPatientIds);
    const preferredHeadPatientId =
      args.headPatientId === undefined
        ? (family.headPatientId ?? null)
        : args.headPatientId;

    if (
      args.headPatientId !== undefined &&
      args.headPatientId !== null &&
      !memberPatientIds.includes(args.headPatientId)
    ) {
      memberPatientIds.push(args.headPatientId);
    }

    const desiredMembers = await Promise.all(
      memberPatientIds.map((patientId) =>
        requirePatient(ctx, ctx.clinicId, patientId),
      ),
    );
    const currentMembers = await getLiveMembersForFamily(ctx, family._id);
    const desiredMemberIds = new Set(
      desiredMembers.map((patient) => patient._id),
    );
    const nextHeadPatientId =
      preferredHeadPatientId !== null &&
      desiredMemberIds.has(preferredHeadPatientId)
        ? preferredHeadPatientId
        : selectNextFamilyHeadId(desiredMembers);

    await Promise.all(
      desiredMembers.map((patient) =>
        clearPriorFamilyHeadIfNeeded(ctx, patient, timestamp, family._id),
      ),
    );

    await Promise.all(
      currentMembers
        .filter((patient) => !desiredMemberIds.has(patient._id))
        .map((patient) =>
          ctx.db.patch(patient._id, {
            familyId: undefined,
            updatedAt: timestamp,
          }),
        ),
    );

    await Promise.all(
      desiredMembers
        .filter((patient) => patient.familyId !== family._id)
        .map((patient) =>
          ctx.db.patch(patient._id, {
            familyId: family._id,
            updatedAt: timestamp,
          }),
        ),
    );

    await ctx.db.patch(family._id, {
      headPatientId: nextHeadPatientId,
      updatedAt: timestamp,
    });

    return await buildFamilyMutationResponse(ctx, family._id);
  },
});

export const removeMember = clinicMutation({
  args: {
    familyId: v.id("families"),
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
    const [family, patient] = await Promise.all([
      requireFamily(ctx, ctx.clinicId, args.familyId),
      requirePatient(ctx, ctx.clinicId, args.patientId),
    ]);

    if (patient.familyId !== family._id) {
      return await buildFamilyMutationResponse(ctx, family._id);
    }

    const timestamp = now();
    const nextHeadPatientId =
      family.headPatientId === patient._id
        ? selectNextFamilyHeadId(
            (await getLiveMembersForFamily(ctx, family._id)).filter(
              (member) => member._id !== patient._id,
            ),
          )
        : family.headPatientId;

    await ctx.db.patch(patient._id, {
      familyId: undefined,
      updatedAt: timestamp,
    });

    await ctx.db.patch(family._id, {
      ...(family.headPatientId === patient._id
        ? { headPatientId: nextHeadPatientId }
        : {}),
      updatedAt: timestamp,
    });

    return await buildFamilyMutationResponse(ctx, family._id);
  },
});

export const remove = clinicMutation({
  args: {
    familyId: v.id("families"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_DELETE);
    const family = await requireFamily(ctx, ctx.clinicId, args.familyId);
    await cascadeDeleteFamily(ctx, ctx.clinicId, family._id);

    return { familyId: family._id };
  },
});
