import { v } from "convex/values";
import { DEFAULT_TREATMENT_COLOR } from "@naab/shared/clinical";
import { HEX_COLOR_REGEX } from "@naab/shared/validation";
import type { Doc, Id } from "../_generated/dataModel";
import type { ClinicMutationCtx, ClinicQueryCtx } from "../functions";
import { AppError, ERROR_CODES } from "../lib/errors";
import type { BackendFilterRule } from "../lib/listing";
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
} from "../lib/listing";
import { now } from "../lib/time";
import { requireTreatment } from "./clinical/records";
import { toIsoTimestamp } from "./readModels";
import { buildSearchText, normalizeSearchTerm } from "./searchText";

type TreatmentCtx = ClinicQueryCtx | ClinicMutationCtx;

export type TreatmentSortBy =
  | "name"
  | "code"
  | "isActive"
  | "price"
  | "color"
  | "sortOrder"
  | "createdAt"
  | "updatedAt";

export type TreatmentDto = ReturnType<typeof toTreatmentDto>;
export type TreatmentSummaryDto = ReturnType<typeof toTreatmentSummaryDto>;

export const treatmentSortByValidator = v.union(
  v.literal("name"),
  v.literal("code"),
  v.literal("isActive"),
  v.literal("price"),
  v.literal("color"),
  v.literal("sortOrder"),
  v.literal("createdAt"),
  v.literal("updatedAt"),
);

export const optionalNullableString = v.optional(v.union(v.string(), v.null()));

interface ListTreatmentsArgs {
  search?: string;
  isActive?: boolean;
  sortBy?: TreatmentSortBy;
  sortOrder?: SortOrder;
}

interface ListTreatmentsPageArgs extends ListTreatmentsArgs {
  page?: number;
  limit?: number;
  filter?: string;
}

interface TreatmentSummaryArgs {
  search?: string;
  isActive?: boolean;
}

interface CreateTreatmentArgs {
  name: string;
  code?: string | null;
  description?: string | null;
  price: number;
  color?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

interface UpdateTreatmentArgs {
  treatmentId: Id<"treatments">;
  name?: string;
  code?: string | null;
  description?: string | null;
  price?: number;
  color?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

function parseIsoTimestamp(value: string): number {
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

function toTreatmentDto(treatment: Doc<"treatments">) {
  return {
    id: String(treatment._id),
    organizationId: String(treatment.clinicId),
    name: treatment.name,
    code: treatment.code ?? null,
    description: treatment.description ?? null,
    color: treatment.color ?? DEFAULT_TREATMENT_COLOR,
    price: String(treatment.price),
    sortOrder: treatment.sortOrder ?? 0,
    isActive: treatment.deletedAt === undefined ? treatment.isActive : false,
    createdAt: toIsoTimestamp(treatment.createdAt) ?? "",
    updatedAt: toIsoTimestamp(treatment.updatedAt) ?? "",
  };
}

function toTreatmentSummaryDto(treatment: Doc<"treatments">) {
  const dto = toTreatmentDto(treatment);

  return {
    id: dto.id,
    name: dto.name,
    code: dto.code,
    color: dto.color,
    price: dto.price,
    isActive: dto.isActive,
    sortOrder: dto.sortOrder,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

function compareTreatments(
  left: TreatmentDto,
  right: TreatmentDto,
  sortBy: TreatmentSortBy,
  sortOrder: SortOrder,
): number {
  switch (sortBy) {
    case "name":
      return compareStrings(left.name, right.name, sortOrder);
    case "code":
      return compareStrings(left.code ?? "", right.code ?? "", sortOrder);
    case "isActive":
      return sortOrder === "asc"
        ? Number(left.isActive) - Number(right.isActive)
        : Number(right.isActive) - Number(left.isActive);
    case "price":
      return sortOrder === "asc"
        ? Number(left.price) - Number(right.price)
        : Number(right.price) - Number(left.price);
    case "color":
      return compareStrings(left.color, right.color, sortOrder);
    case "sortOrder":
      return sortOrder === "asc"
        ? left.sortOrder - right.sortOrder
        : right.sortOrder - left.sortOrder;
    case "createdAt":
      return sortOrder === "asc"
        ? parseIsoTimestamp(left.createdAt) - parseIsoTimestamp(right.createdAt)
        : parseIsoTimestamp(right.createdAt) - parseIsoTimestamp(left.createdAt);
    case "updatedAt":
      return sortOrder === "asc"
        ? parseIsoTimestamp(left.updatedAt) - parseIsoTimestamp(right.updatedAt)
        : parseIsoTimestamp(right.updatedAt) - parseIsoTimestamp(left.updatedAt);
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

function resolveSort(
  sortBy: TreatmentSortBy | undefined,
  sortOrder: SortOrder | undefined,
): { sortBy: TreatmentSortBy; sortOrder: SortOrder } {
  const resolvedSortBy = sortBy ?? "createdAt";

  return {
    sortBy: resolvedSortBy,
    sortOrder:
      sortOrder ?? (resolvedSortBy === "createdAt" ? "desc" : "asc"),
  };
}

function filterByIsActive<T extends { isActive: boolean }>(
  treatments: T[],
  isActive: boolean | undefined,
): T[] {
  if (isActive === undefined) {
    return treatments;
  }

  return treatments.filter((treatment) => treatment.isActive === isActive);
}

async function listVisibleTreatments(
  ctx: TreatmentCtx,
  search?: string,
): Promise<Doc<"treatments">[]> {
  const searchTerm = normalizeSearchTerm(search);
  const treatments = searchTerm
    ? await ctx.db
        .query("treatments")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", searchTerm)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined),
        )
        .collect()
    : await ctx.db
        .query("treatments")
        .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
        .collect();

  return treatments.filter((treatment) => treatment.deletedAt === undefined);
}

async function assertTreatmentNameAvailable(
  ctx: TreatmentCtx,
  name: string,
  excludeTreatmentId?: Id<"treatments">,
) {
  const normalizedName = name.toLowerCase();
  const treatments = await listVisibleTreatments(ctx);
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
  ctx: TreatmentCtx,
  code: string | undefined,
  excludeTreatmentId?: Id<"treatments">,
) {
  if (!code) {
    return;
  }

  const existing = await ctx.db
    .query("treatments")
    .withIndex("by_clinic_code", (q) =>
      q.eq("clinicId", ctx.clinicId).eq("code", code),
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
  ctx: TreatmentCtx,
  treatmentId: Id<"treatments">,
) {
  const treatment = await requireTreatment(ctx, ctx.clinicId, treatmentId);
  if (treatment.deletedAt !== undefined) {
    throw new AppError(ERROR_CODES.TREATMENT_NOT_FOUND);
  }

  return treatment;
}

async function listTreatmentDtos(
  ctx: TreatmentCtx,
  args: ListTreatmentsArgs,
): Promise<TreatmentDto[]> {
  const { sortBy, sortOrder } = resolveSort(args.sortBy, args.sortOrder);
  const treatments = filterByIsActive(
    (await listVisibleTreatments(ctx, args.search)).map(toTreatmentDto),
    args.isActive,
  );
  treatments.sort((left, right) =>
    compareTreatments(left, right, sortBy, sortOrder),
  );

  return treatments;
}

export async function listTreatments(
  ctx: TreatmentCtx,
  args: ListTreatmentsArgs,
) {
  return listTreatmentDtos(ctx, args);
}

export async function listTreatmentsPage(
  ctx: TreatmentCtx,
  args: ListTreatmentsPageArgs,
): Promise<{ data: TreatmentDto[]; meta: ListMeta }> {
  const page = clampPage(args.page);
  const filterNode = parseFilterNode(args.filter);
  const { sortBy, sortOrder } = resolveSort(args.sortBy, args.sortOrder);

  let treatments = filterByIsActive(
    (await listVisibleTreatments(ctx, args.search)).map(toTreatmentDto),
    args.isActive,
  );
  treatments = treatments.filter((treatment) =>
    matchesFilterNode(treatment, filterNode, matchesTreatmentRule),
  );
  treatments.sort((left, right) =>
    compareTreatments(left, right, sortBy, sortOrder),
  );

  const limit =
    args.limit === undefined && args.page === undefined
      ? Math.max(treatments.length, 1)
      : clampLimit(args.limit, 10);
  const offset = (page - 1) * limit;

  return {
    data: treatments.slice(offset, offset + limit),
    meta: buildMeta(treatments.length, page, limit),
  };
}

export async function listTreatmentSummary(
  ctx: TreatmentCtx,
  args: TreatmentSummaryArgs,
) {
  let treatments = filterByIsActive(
    (await listVisibleTreatments(ctx, args.search)).map(toTreatmentSummaryDto),
    args.isActive,
  );

  treatments.sort((left, right) => {
    const createdDiff =
      parseIsoTimestamp(right.createdAt) - parseIsoTimestamp(left.createdAt);
    if (createdDiff !== 0) {
      return createdDiff;
    }

    const updatedDiff =
      parseIsoTimestamp(right.updatedAt) - parseIsoTimestamp(left.updatedAt);
    if (updatedDiff !== 0) {
      return updatedDiff;
    }

    return compareStrings(left.name, right.name, "asc");
  });

  return { data: treatments };
}

export async function getTreatment(
  ctx: TreatmentCtx,
  treatmentId: Id<"treatments">,
) {
  const treatment = await requireActiveTreatment(ctx, treatmentId);

  return toTreatmentDto(treatment);
}

export async function createTreatment(
  ctx: ClinicMutationCtx,
  args: CreateTreatmentArgs,
) {
  const timestamp = now();
  const name = normalizeName(args.name);
  const code = normalizeOptionalString(args.code);
  const description = normalizeOptionalString(args.description);
  const price = normalizePrice(args.price);
  const color = normalizeColor(args.color);
  const sortOrder = normalizeSortOrder(args.sortOrder);

  await assertTreatmentNameAvailable(ctx, name);
  await assertTreatmentCodeAvailable(ctx, code);

  const treatmentId = await ctx.db.insert("treatments", {
    clinicId: ctx.clinicId,
    name,
    code,
    description,
    price,
    color,
    sortOrder,
    isActive: args.isActive ?? true,
    searchText: buildSearchText(name, code, description),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  const treatment = await requireActiveTreatment(ctx, treatmentId);

  return {
    ...toTreatmentDto(treatment),
    treatmentId: treatment._id,
  };
}

export async function updateTreatment(
  ctx: ClinicMutationCtx,
  args: UpdateTreatmentArgs,
) {
  const treatment = await requireActiveTreatment(ctx, args.treatmentId);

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

  if (name !== treatment.name) {
    await assertTreatmentNameAvailable(ctx, name, treatment._id);
  }

  if (code !== treatment.code) {
    await assertTreatmentCodeAvailable(ctx, code, treatment._id);
  }

  await ctx.db.patch(treatment._id, {
    name,
    code,
    description,
    price,
    color,
    sortOrder,
    isActive: args.isActive ?? treatment.isActive,
    searchText: buildSearchText(name, code, description),
    updatedAt: now(),
  });

  const updatedTreatment = await requireActiveTreatment(ctx, treatment._id);

  return {
    ...toTreatmentDto(updatedTreatment),
    treatmentId: updatedTreatment._id,
  };
}
