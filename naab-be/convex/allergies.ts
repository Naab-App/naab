import { v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission
} from './functions';
import {
  ALLERGY_DANGER_LEVELS,
  type AllergyDangerLevel,
  allergyDangerLevelValidator
} from './lib/clinical';
import { AppError, ERROR_CODES } from './lib/errors';
import {
  matchesFilterNode,
  matchesStringRule,
  parseFilterNode,
  type BackendFilterRule
} from './lib/listing';
import { PERMISSIONS } from './lib/rbac/constants';
import { sortOrderValidator } from './lib/validators';
import { now } from './model/clinical/common';
import { requireAllergy } from './model/clinical/records';
import { buildSearchText, normalizeSearchTerm } from './model/searchText';

export type AllergySortBy =
  | 'name'
  | 'dangerLevel'
  | 'description'
  | 'createdAt';

const allergySortByValidator = v.union(
  v.literal('name'),
  v.literal('dangerLevel'),
  v.literal('description'),
  v.literal('createdAt')
);

export interface AllergyDTO {
  id: Id<'allergies'>;
  name: string;
  description: string | null;
  dangerLevel: AllergyDangerLevel;
  organizationId: Id<'clinics'>;
  createdAt: string;
  updatedAt: string;
}

function toAllergyDTO(allergy: Doc<'allergies'>): AllergyDTO {
  return {
    createdAt: new Date(allergy.createdAt).toISOString(),
    dangerLevel: allergy.dangerLevel ?? 'normal',
    description: allergy.description ?? null,
    id: allergy._id,
    name: allergy.name,
    organizationId: allergy.clinicId,
    updatedAt: new Date(allergy.updatedAt).toISOString()
  };
}

function buildAllergySearchText(allergy: {
  name: string;
  description?: string;
}) {
  return buildSearchText(allergy.name, allergy.description);
}

function compareStrings(a: string, b: string, order: 'asc' | 'desc'): number {
  const cmp = a.localeCompare(b, undefined, { sensitivity: 'base' });

  return order === 'asc' ? cmp : -cmp;
}

function compareDangerLevel(
  a: AllergyDangerLevel,
  b: AllergyDangerLevel,
  order: 'asc' | 'desc'
): number {
  const weight: Record<AllergyDangerLevel, number> = { danger: 0, normal: 1 };
  const diff = weight[a] - weight[b];

  return order === 'asc' ? diff : -diff;
}

function applyFilters(
  rows: Doc<'allergies'>[],
  filters: {
    dangerLevel?: AllergyDangerLevel;
    filter?: string;
    search?: string;
  }
): Doc<'allergies'>[] {
  const { dangerLevel, filter, search } = filters;
  const needle = search?.trim().toLowerCase() ?? '';
  const filterNode = parseFilterNode(filter);
  if (dangerLevel === undefined && needle.length === 0 && filterNode === null) {
    return rows;
  }

  return rows.filter((row) => {
    if (dangerLevel !== undefined) {
      const level = row.dangerLevel ?? 'normal';
      if (level !== dangerLevel) {
        return false;
      }
    }
    if (needle.length > 0) {
      const name = row.name.toLowerCase();
      const description = row.description?.toLowerCase() ?? '';
      if (!name.includes(needle) && !description.includes(needle)) {
        return false;
      }
    }
    if (
      !matchesFilterNode(row, filterNode, (item, rule) =>
        matchesAllergyRule(item, rule)
      )
    ) {
      return false;
    }

    return true;
  });
}

function matchesAllergyRule(
  row: Doc<'allergies'>,
  rule: BackendFilterRule
): boolean {
  switch (rule.field) {
    case 'name':
      return matchesStringRule(row.name, rule.operator, rule.value);
    case 'description':
      return matchesStringRule(row.description, rule.operator, rule.value);
    case 'dangerLevel':
      return matchesStringRule(
        row.dangerLevel ?? 'normal',
        rule.operator,
        rule.value
      );
    default:
      return true;
  }
}

function applySorting(
  rows: Doc<'allergies'>[],
  sortBy: AllergySortBy | undefined,
  sortOrder: 'asc' | 'desc'
): Doc<'allergies'>[] {
  const field = sortBy ?? 'createdAt';
  const copy = [...rows];
  copy.sort((a, b) => {
    switch (field) {
      case 'name':
        return compareStrings(a.name, b.name, sortOrder);
      case 'description': {
        const aDesc = a.description ?? '';
        const bDesc = b.description ?? '';
        return compareStrings(aDesc, bDesc, sortOrder);
      }
      case 'dangerLevel':
        return compareDangerLevel(
          a.dangerLevel ?? 'normal',
          b.dangerLevel ?? 'normal',
          sortOrder
        );
      case 'createdAt': {
        const diff = a.createdAt - b.createdAt;
        return sortOrder === 'asc' ? diff : -diff;
      }
      default:
        return 0;
    }
  });

  return copy;
}

export const list = clinicQuery({
  args: {
    dangerLevel: v.optional(allergyDangerLevelValidator),
    filter: v.optional(v.string()),
    search: v.optional(v.string()),
    sortBy: v.optional(allergySortByValidator),
    sortOrder: v.optional(sortOrderValidator)
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_READ);
    const searchTerm = normalizeSearchTerm(args.search);
    const rawRows = searchTerm
      ? await ctx.db
          .query('allergies')
          .withSearchIndex('search_text', (q) =>
            q
              .search('searchText', searchTerm)
              .eq('clinicId', ctx.clinicId)
              .eq('deletedAt', undefined)
          )
          .collect()
      : await ctx.db
          .query('allergies')
          .withIndex('by_clinic', (q) => q.eq('clinicId', ctx.clinicId))
          .collect();
    const liveRows = rawRows.filter((row) => row.deletedAt === undefined);
    const filtered = applyFilters(liveRows, {
      dangerLevel: args.dangerLevel,
      filter: args.filter,
      search: searchTerm ? undefined : args.search
    });
    const sortOrder =
      args.sortOrder ?? (args.sortBy === undefined ? 'desc' : 'asc');
    const sorted = applySorting(filtered, args.sortBy, sortOrder);

    return { data: sorted.map(toAllergyDTO) };
  }
});

export const get = clinicQuery({
  args: {
    allergyId: v.id('allergies')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_READ);
    const allergy = await requireAllergy(ctx, ctx.clinicId, args.allergyId);

    return toAllergyDTO(allergy);
  }
});

export const create = clinicMutation({
  args: {
    name: v.string(),
    description: v.optional(v.union(v.string(), v.null())),
    dangerLevel: allergyDangerLevelValidator
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_CREATE);
    const timestamp = now();
    const trimmedName = args.name.trim();
    const description = args.description?.trim() || undefined;
    const allergyId = await ctx.db.insert('allergies', {
      clinicId: ctx.clinicId,
      createdAt: timestamp,
      dangerLevel: args.dangerLevel,
      description,
      name: trimmedName,
      searchText: buildAllergySearchText({ name: trimmedName, description }),
      updatedAt: timestamp
    });
    const created = await ctx.db.get(allergyId);
    if (!created) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    return toAllergyDTO(created);
  }
});

export const update = clinicMutation({
  args: {
    allergyId: v.id('allergies'),
    name: v.optional(v.string()),
    description: v.optional(v.union(v.string(), v.null())),
    dangerLevel: v.optional(allergyDangerLevelValidator)
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_UPDATE);
    const allergy = await requireAllergy(ctx, ctx.clinicId, args.allergyId);

    const patch: Partial<Doc<'allergies'>> = { updatedAt: now() };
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
    patch.searchText = buildAllergySearchText({ ...allergy, ...patch });

    await ctx.db.patch(allergy._id, patch);
    const refreshed = await ctx.db.get(allergy._id);
    if (!refreshed) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    return toAllergyDTO(refreshed);
  }
});

export const remove = clinicMutation({
  args: {
    allergyId: v.id('allergies')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ALLERGIES_DELETE);
    const allergy = await requireAllergy(ctx, ctx.clinicId, args.allergyId);
    const timestamp = now();
    await ctx.db.patch(allergy._id, {
      deletedAt: timestamp,
      updatedAt: timestamp
    });

    return { allergyId: allergy._id };
  }
});

export const ALLERGY_DANGER_LEVEL_VALUES = ALLERGY_DANGER_LEVELS;
