import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import {
  type AllergyDangerLevel,
  allergyDangerLevelValidator,
} from "./lib/clinical";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  compareStrings,
  matchesFilterNode,
  matchesStringRule,
  parseFilterNode,
  type BackendFilterRule,
  type SortOrder,
} from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { now } from "./lib/time";
import { requireAllergy } from "./model/clinical/records";
import {
  buildSearchText,
  normalizeSearchTerm,
  searchTextIncludes,
} from "./model/searchText";

export type AllergySortBy =
  | "name"
  | "dangerLevel"
  | "description"
  | "createdAt";

const allergySortByValidator = v.union(
  v.literal("name"),
  v.literal("dangerLevel"),
  v.literal("description"),
  v.literal("createdAt"),
);

const DANGER_LEVEL_RANK: Record<AllergyDangerLevel, number> = {
  danger: 0,
  normal: 1,
};

function allergyDangerLevel(
  row: Pick<Doc<"allergies">, "dangerLevel">,
): AllergyDangerLevel {
  return row.dangerLevel ?? "normal";
}

function toAllergyDTO(allergy: Doc<"allergies">) {
  return {
    createdAt: new Date(allergy.createdAt).toISOString(),
    dangerLevel: allergyDangerLevel(allergy),
    description: allergy.description ?? null,
    id: allergy._id,
    name: allergy.name,
    organizationId: allergy.clinicId,
    updatedAt: new Date(allergy.updatedAt).toISOString(),
  };
}

export type AllergyDTO = ReturnType<typeof toAllergyDTO>;

function matchesAllergyRule(
  row: Doc<"allergies">,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "name":
      return matchesStringRule(row.name, rule.operator, rule.value);
    case "description":
      return matchesStringRule(row.description, rule.operator, rule.value);
    case "dangerLevel":
      return matchesStringRule(
        allergyDangerLevel(row),
        rule.operator,
        rule.value,
      );
    default:
      return true;
  }
}

function matchesAllergyRow(
  row: Doc<"allergies">,
  filters: {
    dangerLevel?: AllergyDangerLevel;
    filterNode: ReturnType<typeof parseFilterNode>;
    search?: string;
  },
): boolean {
  if (
    filters.dangerLevel !== undefined &&
    allergyDangerLevel(row) !== filters.dangerLevel
  ) {
    return false;
  }

  const needle = normalizeSearchTerm(filters.search);
  if (
    needle !== null &&
    !searchTextIncludes(row.name, needle) &&
    !searchTextIncludes(row.description, needle)
  ) {
    return false;
  }

  return matchesFilterNode(row, filters.filterNode, matchesAllergyRule);
}

function compareAllergies(
  left: Doc<"allergies">,
  right: Doc<"allergies">,
  sortBy: AllergySortBy,
  sortOrder: SortOrder,
): number {
  switch (sortBy) {
    case "name":
      return compareStrings(left.name, right.name, sortOrder);
    case "description":
      return compareStrings(
        left.description ?? "",
        right.description ?? "",
        sortOrder,
      );
    case "dangerLevel": {
      const diff =
        DANGER_LEVEL_RANK[allergyDangerLevel(left)] -
        DANGER_LEVEL_RANK[allergyDangerLevel(right)];
      return sortOrder === "asc" ? diff : -diff;
    }
    case "createdAt": {
      const diff = left.createdAt - right.createdAt;
      return sortOrder === "asc" ? diff : -diff;
    }
  }
}

export const list = clinicQuery({
  args: {
    dangerLevel: v.optional(allergyDangerLevelValidator),
    filter: v.optional(v.string()),
    search: v.optional(v.string()),
    sortBy: v.optional(allergySortByValidator),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_READ);

    const searchTerm = normalizeSearchTerm(args.search);
    const rawRows = searchTerm
      ? await ctx.db
          .query("allergies")
          .withSearchIndex("search_text", (q) =>
            q
              .search("searchText", searchTerm)
              .eq("clinicId", ctx.clinicId)
              .eq("deletedAt", undefined),
          )
          .collect()
      : await ctx.db
          .query("allergies")
          .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
          .collect();

    const filterNode = parseFilterNode(args.filter);
    const postSearch = searchTerm ? undefined : args.search;
    const needsPostFilter =
      args.dangerLevel !== undefined ||
      normalizeSearchTerm(postSearch) !== null ||
      filterNode !== null;

    const rows = needsPostFilter
      ? rawRows
          .filter((row) => row.deletedAt === undefined)
          .filter((row) =>
            matchesAllergyRow(row, {
              dangerLevel: args.dangerLevel,
              filterNode,
              search: postSearch,
            }),
          )
      : rawRows.filter((row) => row.deletedAt === undefined);

    const sortBy = args.sortBy ?? "createdAt";
    const sortOrder =
      args.sortOrder ?? (args.sortBy === undefined ? "desc" : "asc");
    const sorted = [...rows].sort((left, right) =>
      compareAllergies(left, right, sortBy, sortOrder),
    );

    return { data: sorted.map(toAllergyDTO) };
  },
});

export const get = clinicQuery({
  args: {
    allergyId: v.id("allergies"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_READ);
    const allergy = await requireAllergy(ctx, ctx.clinicId, args.allergyId);

    return toAllergyDTO(allergy);
  },
});

export const create = clinicMutation({
  args: {
    name: v.string(),
    description: v.optional(v.union(v.string(), v.null())),
    dangerLevel: allergyDangerLevelValidator,
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_CREATE);

    const timestamp = now();
    const name = args.name.trim();
    const description = args.description?.trim() || undefined;
    const allergyId = await ctx.db.insert("allergies", {
      clinicId: ctx.clinicId,
      createdAt: timestamp,
      dangerLevel: args.dangerLevel,
      description,
      name,
      searchText: buildSearchText(name, description),
      updatedAt: timestamp,
    });
    const created = await ctx.db.get(allergyId);
    if (!created) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    return toAllergyDTO(created);
  },
});

export const update = clinicMutation({
  args: {
    allergyId: v.id("allergies"),
    name: v.optional(v.string()),
    description: v.optional(v.union(v.string(), v.null())),
    dangerLevel: v.optional(allergyDangerLevelValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_UPDATE);

    const allergy = await requireAllergy(ctx, ctx.clinicId, args.allergyId);
    const patch: Partial<Doc<"allergies">> = { updatedAt: now() };

    if (args.name !== undefined) {
      patch.name = args.name.trim();
    }
    if (args.description !== undefined) {
      const nextDescription = args.description?.trim();
      patch.description = nextDescription ? nextDescription : undefined;
    }
    if (args.dangerLevel !== undefined) {
      patch.dangerLevel = args.dangerLevel;
    }

    const next = { ...allergy, ...patch };
    patch.searchText = buildSearchText(next.name, next.description);

    await ctx.db.patch(allergy._id, patch);
    const refreshed = await ctx.db.get(allergy._id);
    if (!refreshed) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    return toAllergyDTO(refreshed);
  },
});

export const remove = clinicMutation({
  args: {
    allergyId: v.id("allergies"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_DELETE);

    const allergy = await requireAllergy(ctx, ctx.clinicId, args.allergyId);
    const timestamp = now();
    await ctx.db.patch(allergy._id, {
      deletedAt: timestamp,
      updatedAt: timestamp,
    });

    return { allergyId: allergy._id };
  },
});
