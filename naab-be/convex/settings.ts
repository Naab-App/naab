import { v } from 'convex/values';
import type { Doc } from './_generated/dataModel';
import { authedMutation, authedQuery } from './functions';
import { AppError, ERROR_CODES } from './lib/errors';
import { NAAB_BACKEND_VERSION } from './lib/naabBackendVersion';
import { assertConfiguredPublicAssetUrl } from './lib/s3';
import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH
} from '@naab/shared/validation';
import { loadMemberContext } from './model/authz/memberContext';

type UserSettingsPatch = Partial<
  Pick<Doc<'users'>, 'name' | 'firstName' | 'lastName' | 'image'>
>;
type ClinicSettingsPatch = Partial<
  Pick<Doc<'clinics'>, 'name' | 'logo' | 'updatedAt'>
>;

function normalizeRequiredName(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length < DISPLAY_NAME_MIN_LENGTH ||
    trimmed.length > DISPLAY_NAME_MAX_LENGTH
  ) {
    throw new AppError(ERROR_CODES.NAME_LENGTH_INVALID);
  }

  return trimmed;
}

function normalizeOptionalAssetUrl(value: string | null): string | undefined {
  if (value === null) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function splitDisplayName(value: string): Pick<
  Doc<'users'>,
  'firstName' | 'lastName'
> {
  const parts = value.split(/\s+/).filter((part) => part.length > 0);
  if (parts.length <= 1) {
    return {
      firstName: value,
      lastName: undefined
    };
  }

  return {
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts.at(-1)
  };
}

function toCurrentUserSnapshot(user: Doc<'users'>) {
  return {
    _id: user._id,
    _creationTime: user._creationTime,
    name: user.name,
    image: user.image,
    email: user.email,
    emailVerificationTime: user.emailVerificationTime,
    phone: user.phone,
    phoneVerificationTime: user.phoneVerificationTime,
    isAnonymous: user.isAnonymous,
    firstName: user.firstName,
    lastName: user.lastName
  };
}

function toActiveClinicSnapshot(clinic: Doc<'clinics'>, role: string | null) {
  return {
    id: clinic._id,
    name: clinic.name,
    slug: clinic.slug,
    logo: clinic.logo ?? null,
    role
  };
}

export const updateCurrentUser = authedMutation({
  args: {
    name: v.optional(v.string()),
    image: v.optional(v.union(v.string(), v.null()))
  },
  handler: async (ctx, args) => {
    const patch: UserSettingsPatch = {};

    if (args.name !== undefined) {
      const name = normalizeRequiredName(args.name);
      patch.name = name;
      Object.assign(patch, splitDisplayName(name));
    }

    if (args.image !== undefined) {
      patch.image = normalizeOptionalAssetUrl(args.image);
      if (patch.image !== undefined) {
        assertConfiguredPublicAssetUrl(patch.image);
      }
    }

    if (Object.keys(patch).length > 0) {
      await ctx.db.patch(ctx.userId, patch);
    }

    const user = await ctx.db.get(ctx.userId);
    if (!user) {
      throw new AppError(ERROR_CODES.USER_NOT_FOUND);
    }

    return toCurrentUserSnapshot(user);
  }
});

export const getBackendVersion = authedQuery({
  args: {},
  handler: async () => {
    return {
      version: NAAB_BACKEND_VERSION
    };
  }
});

export const updateClinicProfile = authedMutation({
  args: {
    clinicId: v.id('clinics'),
    name: v.optional(v.string()),
    logo: v.optional(v.union(v.string(), v.null()))
  },
  handler: async (ctx, args) => {
    const memberContext = await loadMemberContext(
      ctx,
      ctx.userId,
      args.clinicId
    );
    if (!memberContext) {
      throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }

    if (!memberContext.isOwner) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const clinic = await ctx.db.get(args.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    const patch: ClinicSettingsPatch = {};

    if (args.name !== undefined) {
      patch.name = normalizeRequiredName(args.name);
    }

    if (args.logo !== undefined) {
      patch.logo = normalizeOptionalAssetUrl(args.logo);
      if (patch.logo !== undefined) {
        assertConfiguredPublicAssetUrl(patch.logo);
      }
    }

    if (Object.keys(patch).length > 0) {
      patch.updatedAt = Date.now();
      await ctx.db.patch(args.clinicId, patch);
    }

    const nextClinic =
      Object.keys(patch).length > 0 ? await ctx.db.get(args.clinicId) : clinic;

    if (!nextClinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    return toActiveClinicSnapshot(nextClinic, memberContext.roleName);
  }
});
