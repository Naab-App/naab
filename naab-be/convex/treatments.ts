import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  authedMutation,
  authedQuery,
  requireClinicPermission,
} from "./functions";
import type { BackendFilterRule } from "./lib/listing";
import {
  buildMeta,
  clampLimit,
  clampPage,
  compareStrings,
  matchesBooleanRule,
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type ListMeta,
  type SortOrder,
} from "./lib/listing";
import { AppError, ERROR_CODES } from "./lib/errors";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator as listSortOrderValidator } from "./lib/validators";
import { treatmentScopeValidator } from "./lib/clinical";
import { loadMemberContext } from "./model/authz/memberContext";
import { now } from "./model/clinical/common";
import { requireTreatment } from "./model/clinical/records";
import {
  buildSearchText,
  normalizeSearchTerm,
  searchTextIncludes,
} from "./model/searchText";

import {
  DEFAULT_TREATMENT_COLOR,
  DEFAULT_TREATMENT_SCOPE,
  TREATMENT_SCOPES,
  type TreatmentScope,
} from "@naab/shared/clinical";
import { HEX_COLOR_REGEX } from "@naab/shared/validation";

type TreatmentReadCtx = Pick<QueryCtx | MutationCtx, "db">;
type TreatmentAccessCtx = (QueryCtx | MutationCtx) & {
  currentUser: Doc<"users">;
  userId: Id<"users">;
};

type TreatmentSortBy =
  | "name"
  | "code"
  | "isActive"
  | "price"
  | "color"
  | "scope"
  | "sortOrder"
  | "createdAt"
  | "updatedAt";

function toIsoString(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

function toTimestamp(value: string): number {
  return Date.parse(value);
}

function normalizeOptionalString(value?: string | null): string | undefined {
  const trimmed = value?.trim();

  return trimmed ? trimmed : undefined;
}

function normalizeName(value: string): string {
  const trimmed = value.trim();

  if (!trimmed) {
    throw new AppError(ERROR_CODES.TREATMENT_NAME_REQUIRED);
  }

  return trimmed;
}

function normalizePrice(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new AppError(ERROR_CODES.TREATMENT_PRICE_INVALID);
  }

  return value;
}

function normalizeColor(value?: string | null): string {
  const normalized = (
    normalizeOptionalString(value) ?? DEFAULT_TREATMENT_COLOR
  ).toUpperCase();

  if (!HEX_COLOR_REGEX.test(normalized)) {
    throw new AppError(ERROR_CODES.TREATMENT_COLOR_INVALID);
  }

  return normalized;
}

function normalizeSortOrder(value?: number | null): number {
  const normalized = value ?? 0;

  if (!Number.isInteger(normalized) || normalized < 0) {
    throw new AppError(ERROR_CODES.TREATMENT_SORT_ORDER_INVALID);
  }

  return normalized;
}

function normalizeScope(value?: string | null): TreatmentScope {
  if (value === undefined || value === null) {
    return DEFAULT_TREATMENT_SCOPE;
  }

  if (!TREATMENT_SCOPES.includes(value as TreatmentScope)) {
    throw new AppError(ERROR_CODES.TREATMENT_SCOPE_INVALID);
  }

  return value as TreatmentScope;
}

function buildTreatmentSearchText(treatment: {
  name: string;
  code?: string;
  description?: string;
}) {
  return buildSearchText(treatment.name, treatment.code, treatment.description);
}

function toTreatmentDto(treatment: Doc<"treatments">) {
  return {
    id: String(treatment._id),
    organizationId: String(treatment.clinicId),
    name: treatment.name,
    code: treatment.code ?? null,
    description: treatment.description ?? null,
    color: treatment.color ?? DEFAULT_TREATMENT_COLOR,
    scope: treatment.scope ?? DEFAULT_TREATMENT_SCOPE,
    price: String(treatment.price),
    sortOrder: treatment.sortOrder ?? 0,
    isActive: treatment.deletedAt === undefined ? treatment.isActive : false,
    createdAt: toIsoString(treatment.createdAt),
    updatedAt: toIsoString(treatment.updatedAt),
  };
}

function toTreatmentSummaryDto(treatment: Doc<"treatments">) {
  return {
    id: String(treatment._id),
    name: treatment.name,
    code: treatment.code ?? null,
    color: treatment.color ?? DEFAULT_TREATMENT_COLOR,
    scope: treatment.scope ?? DEFAULT_TREATMENT_SCOPE,
    price: String(treatment.price),
    isActive: treatment.deletedAt === undefined ? treatment.isActive : false,
    sortOrder: treatment.sortOrder ?? 0,
    createdAt: toIsoString(treatment.createdAt),
    updatedAt: toIsoString(treatment.updatedAt),
  };
}

type TreatmentDto = ReturnType<typeof toTreatmentDto>;
type TreatmentSummaryDto = ReturnType<typeof toTreatmentSummaryDto>;

interface TreatmentListResponse {
  data: TreatmentDto[];
  meta: ListMeta;
}

interface TreatmentSummaryListResponse {
  data: TreatmentSummaryDto[];
}

const listSortByValidator = v.union(
  v.literal("name"),
  v.literal("code"),
  v.literal("isActive"),
  v.literal("price"),
  v.literal("color"),
  v.literal("scope"),
  v.literal("sortOrder"),
  v.literal("createdAt"),
  v.literal("updatedAt"),
);

function matchesSearch(treatment: TreatmentDto, searchLower: string): boolean {
  if (searchTextIncludes(treatment.name, searchLower)) return true;
  if (treatment.code && searchTextIncludes(treatment.code, searchLower)) {
    return true;
  }
  if (
    treatment.description &&
    searchTextIncludes(treatment.description, searchLower)
  ) {
    return true;
  }
  return false;
}

function compareTreatments(
  a: TreatmentDto,
  b: TreatmentDto,
  sortBy: TreatmentSortBy,
  sortOrder: SortOrder,
): number {
  switch (sortBy) {
    case "name":
      return compareStrings(a.name, b.name, sortOrder);
    case "code":
      return compareStrings(a.code ?? "", b.code ?? "", sortOrder);
    case "isActive":
      return sortOrder === "asc"
        ? Number(a.isActive) - Number(b.isActive)
        : Number(b.isActive) - Number(a.isActive);
    case "price":
      return sortOrder === "asc"
        ? Number(a.price) - Number(b.price)
        : Number(b.price) - Number(a.price);
    case "color":
      return compareStrings(a.color ?? "", b.color ?? "", sortOrder);
    case "scope":
      return compareStrings(a.scope, b.scope, sortOrder);
    case "sortOrder":
      return sortOrder === "asc"
        ? a.sortOrder - b.sortOrder
        : b.sortOrder - a.sortOrder;
    case "createdAt":
      return sortOrder === "asc"
        ? toTimestamp(a.createdAt) - toTimestamp(b.createdAt)
        : toTimestamp(b.createdAt) - toTimestamp(a.createdAt);
    case "updatedAt":
      return sortOrder === "asc"
        ? toTimestamp(a.updatedAt) - toTimestamp(b.updatedAt)
        : toTimestamp(b.updatedAt) - toTimestamp(a.updatedAt);
    default:
      return 0;
  }
}

function matchesTreatmentRule(
  treatment: TreatmentDto,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "name":
      return matchesStringRule(treatment.name, rule.operator, rule.value);
    case "code":
      return matchesStringRule(
        treatment.code ?? null,
        rule.operator,
        rule.value,
      );
    case "description":
      return matchesStringRule(
        treatment.description ?? null,
        rule.operator,
        rule.value,
      );
    case "isActive":
      return matchesBooleanRule(treatment.isActive, rule.operator, rule.value);
    case "scope":
      return matchesStringRule(treatment.scope, rule.operator, rule.value);
    case "price":
      return matchesNumberRule(
        Number(treatment.price),
        rule.operator,
        rule.value,
      );
    case "sortOrder":
      return matchesNumberRule(treatment.sortOrder, rule.operator, rule.value);
    case "createdAt":
      return matchesDateRule(treatment.createdAt, rule.operator, rule.value);
    case "updatedAt":
      return matchesDateRule(treatment.updatedAt, rule.operator, rule.value);
    default:
      return true;
  }
}

async function requireTreatmentAccess(
  ctx: TreatmentAccessCtx,
  inputClinicId?: Id<"clinics">,
) {
  const clinicId = inputClinicId ?? ctx.currentUser.activeClinicId;
  if (!clinicId) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  const clinic = await ctx.db.get(clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  const memberContext = await loadMemberContext(ctx, ctx.userId, clinicId);
  if (!memberContext) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  return {
    clinicId,
    ...memberContext,
  };
}

async function listVisibleTreatments(
  ctx: TreatmentReadCtx,
  clinicId: Id<"clinics">,
  search?: string,
): Promise<Doc<"treatments">[]> {
  const searchTerm = normalizeSearchTerm(search);
  const treatments = searchTerm
    ? await ctx.db
        .query("treatments")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", searchTerm)
            .eq("clinicId", clinicId)
            .eq("deletedAt", undefined),
        )
        .collect()
    : await ctx.db
        .query("treatments")
        .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
        .collect();

  return treatments.filter((treatment) => treatment.deletedAt === undefined);
}

async function assertTreatmentNameAvailable(
  ctx: TreatmentReadCtx,
  clinicId: Id<"clinics">,
  name: string,
  excludeTreatmentId?: Id<"treatments">,
) {
  const treatments = await listVisibleTreatments(ctx, clinicId);
  const normalizedName = name.toLowerCase();
  const clash = treatments.find(
    (treatment) =>
      treatment._id !== excludeTreatmentId &&
      treatment.name.toLowerCase() === normalizedName,
  );

  if (clash) {
    throw new AppError(ERROR_CODES.TREATMENT_NAME_TAKEN);
  }
}

async function assertTreatmentCodeAvailable(
  ctx: TreatmentReadCtx,
  clinicId: Id<"clinics">,
  code: string | undefined,
  excludeTreatmentId?: Id<"treatments">,
) {
  if (!code) {
    return;
  }

  const existing = await ctx.db
    .query("treatments")
    .withIndex("by_clinic_code", (q) =>
      q.eq("clinicId", clinicId).eq("code", code),
    )
    .collect();

  const clash = existing.find(
    (treatment) =>
      treatment.deletedAt === undefined && treatment._id !== excludeTreatmentId,
  );

  if (clash) {
    throw new AppError(ERROR_CODES.TREATMENT_CODE_TAKEN);
  }
}

async function requireActiveTreatment(
  ctx: TreatmentReadCtx,
  clinicId: Id<"clinics">,
  treatmentId: Id<"treatments">,
) {
  const treatment = await requireTreatment(ctx, clinicId, treatmentId);
  if (treatment.deletedAt !== undefined) {
    throw new AppError(ERROR_CODES.TREATMENT_NOT_FOUND);
  }

  return treatment;
}

async function listReadableTreatmentDtos(
  ctx: TreatmentAccessCtx,
  clinicId?: Id<"clinics">,
  search?: string,
) {
  const access = await requireTreatmentAccess(ctx, clinicId);
  requireClinicPermission(access, PERMISSIONS.TREATMENTS_READ);

  return (await listVisibleTreatments(ctx, access.clinicId, search)).map(
    toTreatmentDto,
  );
}

function filterTreatmentDtos(
  treatments: TreatmentDto[],
  filters: { isActive?: boolean; search?: string },
) {
  let filtered = treatments;

  if (filters.isActive !== undefined) {
    filtered = filtered.filter(
      (treatment) => treatment.isActive === filters.isActive,
    );
  }

  if (filters.search && filters.search.trim().length > 0) {
    const searchLower = normalizeSearchTerm(filters.search);
    if (searchLower === null) {
      return filtered;
    }
    filtered = filtered.filter((treatment) =>
      matchesSearch(treatment, searchLower),
    );
  }

  return filtered;
}

export const list = authedQuery({
  args: {
    clinicId: v.optional(v.id("clinics")),
    search: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    sortBy: v.optional(listSortByValidator),
    sortOrder: v.optional(listSortOrderValidator),
  },
  handler: async (ctx, args) => {
    const filtered = filterTreatmentDtos(
      await listReadableTreatmentDtos(ctx, args.clinicId, args.search),
      { ...args, search: undefined },
    );

    const sortBy = args.sortBy ?? "createdAt";
    const sortOrder =
      args.sortOrder ?? (sortBy === "createdAt" ? "desc" : "asc");
    filtered.sort((a, b) => compareTreatments(a, b, sortBy, sortOrder));

    return filtered;
  },
});

export const listPage = authedQuery({
  args: {
    clinicId: v.optional(v.id("clinics")),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    sortBy: v.optional(listSortByValidator),
    sortOrder: v.optional(listSortOrderValidator),
  },
  handler: async (ctx, args): Promise<TreatmentListResponse> => {
    const page = clampPage(args.page);
    const filterNode = parseFilterNode(args.filter);
    let filtered = filterTreatmentDtos(
      await listReadableTreatmentDtos(ctx, args.clinicId, args.search),
      { ...args, search: undefined },
    );

    filtered = filtered.filter((treatment) =>
      matchesFilterNode(treatment, filterNode, matchesTreatmentRule),
    );

    const sortBy = args.sortBy ?? "createdAt";
    const sortOrder =
      args.sortOrder ?? (sortBy === "createdAt" ? "desc" : "asc");
    filtered.sort((a, b) => compareTreatments(a, b, sortBy, sortOrder));
    const limit =
      args.limit === undefined && args.page === undefined
        ? Math.max(filtered.length, 1)
        : clampLimit(args.limit, 10);
    const offset = (page - 1) * limit;

    return {
      data: filtered.slice(offset, offset + limit),
      meta: buildMeta(filtered.length, page, limit),
    };
  },
});

export const summary = authedQuery({
  args: {
    clinicId: v.optional(v.id("clinics")),
    search: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args): Promise<TreatmentSummaryListResponse> => {
    const access = await requireTreatmentAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.TREATMENTS_READ);
    let filtered = (
      await listVisibleTreatments(ctx, access.clinicId, args.search)
    ).map(toTreatmentSummaryDto);

    if (args.isActive !== undefined) {
      filtered = filtered.filter(
        (treatment) => treatment.isActive === args.isActive,
      );
    }

    filtered.sort((left, right) => {
      const createdDiff =
        toTimestamp(right.createdAt) - toTimestamp(left.createdAt);
      if (createdDiff !== 0) {
        return createdDiff;
      }

      const updatedDiff =
        toTimestamp(right.updatedAt) - toTimestamp(left.updatedAt);
      if (updatedDiff !== 0) {
        return updatedDiff;
      }

      return compareStrings(left.name, right.name, "asc");
    });

    return { data: filtered };
  },
});

export const get = authedQuery({
  args: {
    clinicId: v.optional(v.id("clinics")),
    treatmentId: v.id("treatments"),
  },
  handler: async (ctx, args) => {
    const access = await requireTreatmentAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.TREATMENTS_READ);
    const treatment = await requireActiveTreatment(
      ctx,
      access.clinicId,
      args.treatmentId,
    );

    return toTreatmentDto(treatment);
  },
});

export const create = authedMutation({
  args: {
    clinicId: v.optional(v.id("clinics")),
    name: v.string(),
    code: v.optional(v.union(v.string(), v.null())),
    description: v.optional(v.union(v.string(), v.null())),
    price: v.number(),
    color: v.optional(v.union(v.string(), v.null())),
    scope: v.optional(treatmentScopeValidator),
    sortOrder: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const access = await requireTreatmentAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.TREATMENTS_CREATE);
    const timestamp = now();
    const name = normalizeName(args.name);
    const code = normalizeOptionalString(args.code);
    const description = normalizeOptionalString(args.description);
    const price = normalizePrice(args.price);
    const color = normalizeColor(args.color);
    const scope = normalizeScope(args.scope);
    const sortOrder = normalizeSortOrder(args.sortOrder);

    await assertTreatmentNameAvailable(ctx, access.clinicId, name);
    await assertTreatmentCodeAvailable(ctx, access.clinicId, code);

    const treatmentId = await ctx.db.insert("treatments", {
      clinicId: access.clinicId,
      name,
      code,
      description,
      price,
      color,
      scope,
      sortOrder,
      isActive: args.isActive ?? true,
      searchText: buildTreatmentSearchText({ name, code, description }),
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    const treatment = await requireActiveTreatment(
      ctx,
      access.clinicId,
      treatmentId,
    );

    return {
      ...toTreatmentDto(treatment),
      treatmentId: treatment._id,
    };
  },
});

export const update = authedMutation({
  args: {
    clinicId: v.optional(v.id("clinics")),
    treatmentId: v.id("treatments"),
    name: v.optional(v.string()),
    code: v.optional(v.union(v.string(), v.null())),
    description: v.optional(v.union(v.string(), v.null())),
    price: v.optional(v.number()),
    color: v.optional(v.union(v.string(), v.null())),
    scope: v.optional(treatmentScopeValidator),
    sortOrder: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const access = await requireTreatmentAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.TREATMENTS_UPDATE);
    const treatment = await requireActiveTreatment(
      ctx,
      access.clinicId,
      args.treatmentId,
    );

    const name =
      args.name !== undefined ? normalizeName(args.name) : treatment.name;
    const code =
      args.code !== undefined
        ? normalizeOptionalString(args.code)
        : treatment.code;
    const description =
      args.description !== undefined
        ? normalizeOptionalString(args.description)
        : treatment.description;
    const price =
      args.price !== undefined ? normalizePrice(args.price) : treatment.price;
    const color =
      args.color !== undefined
        ? normalizeColor(args.color)
        : normalizeColor(treatment.color);
    const sortOrder =
      args.sortOrder !== undefined
        ? normalizeSortOrder(args.sortOrder)
        : (treatment.sortOrder ?? 0);
    const currentScope = treatment.scope ?? DEFAULT_TREATMENT_SCOPE;
    const requestedScope =
      args.scope !== undefined ? normalizeScope(args.scope) : currentScope;

    if (name !== treatment.name) {
      await assertTreatmentNameAvailable(
        ctx,
        access.clinicId,
        name,
        treatment._id,
      );
    }

    if (code !== treatment.code) {
      await assertTreatmentCodeAvailable(
        ctx,
        access.clinicId,
        code,
        treatment._id,
      );
    }

    await ctx.db.patch(treatment._id, {
      name,
      code,
      description,
      price,
      color,
      scope: requestedScope,
      sortOrder,
      isActive: args.isActive ?? treatment.isActive,
      searchText: buildTreatmentSearchText({ name, code, description }),
      updatedAt: now(),
    });

    const updatedTreatment = await requireActiveTreatment(
      ctx,
      access.clinicId,
      treatment._id,
    );

    return {
      ...toTreatmentDto(updatedTreatment),
      treatmentId: updatedTreatment._id,
    };
  },
});

