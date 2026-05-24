import { SAVED_FILTER_NAME_MAX_LENGTH } from "@naab/shared/validation";
import type { Doc, Id } from "../_generated/dataModel";
import type { ClinicMutationCtx, ClinicQueryCtx } from "../functions";
import { AppError, ERROR_CODES } from "../lib/errors";

type SavedFilterCtx = ClinicQueryCtx | ClinicMutationCtx;

function toSavedFilterDto(filter: Doc<"savedFilters">) {
  return {
    id: filter._id,
    name: filter.name,
    feature: filter.feature,
    filterData: filter.filterData,
    organizationId: filter.clinicId,
    createdBy: filter.userId,
    createdAt: new Date(filter.createdAt).toISOString(),
    updatedAt: new Date(filter.updatedAt).toISOString(),
  };
}

export type SavedFilterDto = ReturnType<typeof toSavedFilterDto>;

function assertSavedFilterName(name: string): void {
  if (name.length > SAVED_FILTER_NAME_MAX_LENGTH) {
    throw new AppError(ERROR_CODES.SAVED_FILTER_NAME_LENGTH_INVALID);
  }
}

async function requireOwnedSavedFilter(
  ctx: SavedFilterCtx,
  filterId: Id<"savedFilters">,
): Promise<Doc<"savedFilters">> {
  const filter = await ctx.db.get(filterId);
  if (
    !filter ||
    filter.userId !== ctx.userId ||
    filter.clinicId !== ctx.clinicId
  ) {
    throw new AppError(ERROR_CODES.SAVED_FILTER_NOT_FOUND);
  }

  return filter;
}

export async function listSavedFilters(ctx: SavedFilterCtx, feature: string) {
  const rows = await ctx.db
    .query("savedFilters")
    .withIndex("by_user_and_clinic_and_feature", (q) =>
      q
        .eq("userId", ctx.userId)
        .eq("clinicId", ctx.clinicId)
        .eq("feature", feature),
    )
    .collect();

  return rows
    .toSorted((left, right) => right.createdAt - left.createdAt)
    .map(toSavedFilterDto);
}

export async function getSavedFilter(
  ctx: SavedFilterCtx,
  filterId: Id<"savedFilters">,
) {
  const filter = await requireOwnedSavedFilter(ctx, filterId);

  return toSavedFilterDto(filter);
}

export async function createSavedFilter(
  ctx: ClinicMutationCtx,
  args: { name: string; feature: string; filterData: unknown },
) {
  const timestamp = Date.now();
  const name = args.name.trim();
  assertSavedFilterName(name);
  const feature = args.feature.trim();

  const filterId = await ctx.db.insert("savedFilters", {
    userId: ctx.userId,
    clinicId: ctx.clinicId,
    feature,
    name,
    filterData: args.filterData,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  return toSavedFilterDto({
    _id: filterId,
    _creationTime: timestamp,
    userId: ctx.userId,
    clinicId: ctx.clinicId,
    feature,
    name,
    filterData: args.filterData,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

export async function updateSavedFilter(
  ctx: ClinicMutationCtx,
  args: {
    filterId: Id<"savedFilters">;
    name?: string;
    filterData?: unknown;
  },
) {
  const filter = await requireOwnedSavedFilter(ctx, args.filterId);
  const patch: Partial<Doc<"savedFilters">> = { updatedAt: Date.now() };

  if (args.name !== undefined) {
    const name = args.name.trim();
    assertSavedFilterName(name);
    patch.name = name;
  }
  if (args.filterData !== undefined) {
    patch.filterData = args.filterData;
  }

  await ctx.db.patch(filter._id, patch);

  return toSavedFilterDto({ ...filter, ...patch });
}

export async function removeSavedFilter(
  ctx: ClinicMutationCtx,
  filterId: Id<"savedFilters">,
) {
  const filter = await requireOwnedSavedFilter(ctx, filterId);
  await ctx.db.delete(filter._id);

  return { filterId: filter._id };
}
