import { v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import {
  clinicMutation,
  clinicQuery,
  type ClinicMutationCtx,
  type ClinicQueryCtx
} from './functions';
import { AppError, ERROR_CODES } from './lib/errors';

import { SAVED_FILTER_NAME_MAX_LENGTH } from "@naab/shared/validation";

type SavedFilterCtx =
  | Pick<ClinicQueryCtx, 'db' | 'userId' | 'clinicId'>
  | Pick<ClinicMutationCtx, 'db' | 'userId' | 'clinicId'>;

export interface SavedFilterDTO {
  id: Id<'savedFilters'>;
  name: string;
  feature: string;
  filterData: unknown;
  organizationId: Id<'clinics'>;
  createdBy: Id<'users'>;
  createdAt: string;
  updatedAt: string;
}

function toSavedFilterDTO(filter: Doc<'savedFilters'>): SavedFilterDTO {
  return {
    id: filter._id,
    name: filter.name,
    feature: filter.feature,
    filterData: filter.filterData,
    organizationId: filter.clinicId,
    createdBy: filter.userId,
    createdAt: new Date(filter.createdAt).toISOString(),
    updatedAt: new Date(filter.updatedAt).toISOString()
  };
}

async function requireOwnedSavedFilter(
  ctx: SavedFilterCtx,
  filterId: Id<'savedFilters'>
): Promise<Doc<'savedFilters'>> {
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

export const list = clinicQuery({
  args: {
    feature: v.string()
  },
  handler: async (ctx, args): Promise<SavedFilterDTO[]> => {
    const rows = await ctx.db
      .query('savedFilters')
      .withIndex('by_user_and_clinic_and_feature', (q) =>
        q
          .eq('userId', ctx.userId)
          .eq('clinicId', ctx.clinicId)
          .eq('feature', args.feature)
      )
      .collect();

    const sorted = [...rows].sort(
      (a, b) => b.createdAt - a.createdAt
    );

    return sorted.map(toSavedFilterDTO);
  }
});

export const get = clinicQuery({
  args: {
    filterId: v.id('savedFilters')
  },
  handler: async (ctx, args): Promise<SavedFilterDTO> => {
    const filter = await requireOwnedSavedFilter(ctx, args.filterId);

    return toSavedFilterDTO(filter);
  }
});

export const create = clinicMutation({
  args: {
    name: v.string(),
    feature: v.string(),
    filterData: v.any()
  },
  handler: async (ctx, args): Promise<SavedFilterDTO> => {
    const timestamp = Date.now();
    const trimmedName = args.name.trim();
    if (trimmedName.length > SAVED_FILTER_NAME_MAX_LENGTH) {
      throw new AppError(ERROR_CODES.SAVED_FILTER_NAME_LENGTH_INVALID);
    }
    const trimmedFeature = args.feature.trim();
    const filterId = await ctx.db.insert('savedFilters', {
      userId: ctx.userId,
      clinicId: ctx.clinicId,
      feature: trimmedFeature,
      name: trimmedName,
      filterData: args.filterData,
      createdAt: timestamp,
      updatedAt: timestamp
    });
    const created = await ctx.db.get(filterId);
    if (!created) {
      throw new AppError(ERROR_CODES.SAVED_FILTER_NOT_FOUND);
    }

    return toSavedFilterDTO(created);
  }
});

export const update = clinicMutation({
  args: {
    filterId: v.id('savedFilters'),
    name: v.optional(v.string()),
    filterData: v.optional(v.any())
  },
  handler: async (ctx, args): Promise<SavedFilterDTO> => {
    const filter = await requireOwnedSavedFilter(ctx, args.filterId);
    const patch: Partial<Doc<'savedFilters'>> = { updatedAt: Date.now() };
    if (args.name !== undefined) {
      const trimmedName = args.name.trim();
      if (trimmedName.length > SAVED_FILTER_NAME_MAX_LENGTH) {
        throw new AppError(ERROR_CODES.SAVED_FILTER_NAME_LENGTH_INVALID);
      }
      patch.name = trimmedName;
    }
    if (args.filterData !== undefined) {
      patch.filterData = args.filterData;
    }

    await ctx.db.patch(filter._id, patch);
    const refreshed = await ctx.db.get(filter._id);
    if (!refreshed) {
      throw new AppError(ERROR_CODES.SAVED_FILTER_NOT_FOUND);
    }

    return toSavedFilterDTO(refreshed);
  }
});

export const remove = clinicMutation({
  args: {
    filterId: v.id('savedFilters')
  },
  handler: async (ctx, args): Promise<{ filterId: Id<'savedFilters'> }> => {
    const filter = await requireOwnedSavedFilter(ctx, args.filterId);
    await ctx.db.delete(filter._id);

    return { filterId: filter._id };
  }
});
