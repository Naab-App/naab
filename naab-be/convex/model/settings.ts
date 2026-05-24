import { splitDisplayName } from '@naab/shared/display-name';
import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH
} from '@naab/shared/validation';
import type { Doc, Id } from '../_generated/dataModel';
import type { AuthedMutationCtx } from '../functions';
import { AppError, ERROR_CODES } from '../lib/errors';
import { normalizeOptionalPublicAssetUrl } from '../lib/s3';
import { loadMemberContext } from './authz/memberContext';
import { now } from '../lib/time';
import { requireClinic, toClinicProfileSnapshot } from './clinics';
import { toCurrentUserSnapshot } from './users';

type UserSettingsPatch = Partial<
  Pick<Doc<'users'>, 'name' | 'firstName' | 'lastName' | 'image'>
>;
type ClinicSettingsPatch = Partial<
  Pick<Doc<'clinics'>, 'name' | 'logo' | 'updatedAt'>
>;

function normalizeRequiredDisplayName(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length < DISPLAY_NAME_MIN_LENGTH ||
    trimmed.length > DISPLAY_NAME_MAX_LENGTH
  ) {
    throw new AppError(ERROR_CODES.NAME_LENGTH_INVALID);
  }

  return trimmed;
}

export async function updateCurrentUserProfile(
  ctx: AuthedMutationCtx,
  args: { name?: string; image?: string | null }
) {
  const patch: UserSettingsPatch = {};

  if (args.name !== undefined) {
    const name = normalizeRequiredDisplayName(args.name);
    patch.name = name;
    Object.assign(patch, splitDisplayName(name));
  }

  if (args.image !== undefined) {
    patch.image = normalizeOptionalPublicAssetUrl(args.image);
  }

  if (Object.keys(patch).length > 0) {
    await ctx.db.patch(ctx.userId, patch);
  }

  return toCurrentUserSnapshot({ ...ctx.currentUser, ...patch });
}

export async function updateClinicProfileForOwner(
  ctx: AuthedMutationCtx,
  args: { clinicId: Id<'clinics'>; name?: string; logo?: string | null }
) {
  const memberContext = await loadMemberContext(ctx, ctx.userId, args.clinicId);
  if (!memberContext) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  if (!memberContext.isOwner) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  const clinic = await requireClinic(ctx, args.clinicId);
  const patch: ClinicSettingsPatch = {};

  if (args.name !== undefined) {
    patch.name = normalizeRequiredDisplayName(args.name);
  }

  if (args.logo !== undefined) {
    patch.logo = normalizeOptionalPublicAssetUrl(args.logo);
  }

  if (Object.keys(patch).length > 0) {
    patch.updatedAt = now();
    await ctx.db.patch(args.clinicId, patch);
  }

  return toClinicProfileSnapshot(
    { ...clinic, ...patch },
    memberContext.roleName
  );
}
