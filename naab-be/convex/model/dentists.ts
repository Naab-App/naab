import type { Doc, Id } from "../_generated/dataModel";
import { AppError, ERROR_CODES } from "../lib/errors";
import { buildMeta, clampLimit, clampPage, isDefined } from "../lib/listing";
import { PERMISSIONS, SYSTEM_ROLES } from "../lib/rbac/constants";
import type { ClinicMutationCtx, ClinicQueryCtx } from "../functions";
import { findDentistByMember, requireDentistMemberForClinic } from "./authz/dentist";
import {
  hasAllPermissionValues,
  hasPermissionValue,
} from "@naab/shared/rbac";
import {
  getMemberStatus,
  isActiveMember,
  loadClinicMemberById,
} from "./authz/membership";
import { getSystemRoleIdByName } from "./authz/roles";
import { now } from "../lib/time";
import { insertDefaultDentistForMember } from "./dentistProfile";
import { toIsoTimestamp } from "./readModels";
import { normalizeSearchTerm, searchTextIncludes } from "./searchText";
import { formatUserDisplayName } from "./users";

type DentistReadCtx = ClinicQueryCtx;
type DentistWriteCtx = ClinicMutationCtx;
type DentistDoc = Doc<"dentists">;
type DentistSummaryScope = "all" | "own";

export type DentistDto = Awaited<ReturnType<typeof toDentistDto>>;
type DentistSummaryDto = Awaited<ReturnType<typeof toDentistSummaryDto>>;

export function normalizeOptionalDentistField(
  value: string | undefined | null,
) {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : undefined;
}

function paginate<T>(items: T[], page: number, limit: number) {
  const total = items.length;
  const start = (page - 1) * limit;

  return {
    data: items.slice(start, start + limit),
    meta: buildMeta(total, page, limit),
  };
}

async function listClinicMembers(ctx: DentistReadCtx) {
  return (
    await ctx.db
      .query("clinicMembers")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect()
  ).filter(
    (member) => member.deletedAt === undefined && isActiveMember(member),
  );
}

export async function toDentistDto(
  ctx: DentistReadCtx,
  dentist: DentistDoc,
  member: Doc<"clinicMembers">,
) {
  const user = await ctx.db.get(member.userId);

  return {
    id: dentist._id,
    memberId: dentist.memberId,
    userId: member.userId,
    licenseNumber: dentist.licenseNumber ?? null,
    specialization: dentist.specialization ?? null,
    phone: null,
    bio: null,
    commissionRate: dentist.commissionRate,
    color: dentist.color,
    isArchived:
      dentist.deletedAt !== undefined || member.deletedAt !== undefined,
    organizationId: ctx.clinicId,
    user: {
      id: member.userId,
      name: formatUserDisplayName(user),
      email: user?.email ?? "",
      image: user?.image ?? null,
    },
    createdAt: toIsoTimestamp(dentist.createdAt)!,
    updatedAt: toIsoTimestamp(dentist.updatedAt)!,
  };
}

async function toDentistSummaryDto(
  ctx: DentistReadCtx,
  dentist: DentistDoc,
  member: Doc<"clinicMembers">,
) {
  const user = await ctx.db.get(member.userId);

  return {
    id: dentist._id,
    memberId: dentist.memberId,
    userId: member.userId,
    specialization: dentist.specialization ?? null,
    color: dentist.color,
    isArchived:
      dentist.deletedAt !== undefined || member.deletedAt !== undefined,
    user: {
      id: member.userId,
      name: formatUserDisplayName(user),
      image: user?.image ?? null,
    },
  };
}

async function listLiveDentists(ctx: DentistReadCtx) {
  const members = await listClinicMembers(ctx);
  const dentists = await Promise.all(
    members.map((member) => findDentistByMember(ctx, member._id)),
  );

  return dentists.filter(isDefined);
}

function resolveDentistSummaryScope(ctx: DentistReadCtx): DentistSummaryScope {
  if (
    hasPermissionValue(ctx.permissions, PERMISSIONS.DENTISTS_READ) ||
    hasPermissionValue(ctx.permissions, PERMISSIONS.STAFF_READ) ||
    hasAllPermissionValues(ctx.permissions, [
      PERMISSIONS.OTHER_VISITS_READ,
      PERMISSIONS.OTHER_TREATMENT_PLANS_READ,
    ])
  ) {
    return "all";
  }

  if (
    ctx.dentistId !== null &&
    hasAllPermissionValues(ctx.permissions, [
      PERMISSIONS.MY_VISITS_READ,
      PERMISSIONS.MY_TREATMENT_PLANS_READ,
    ])
  ) {
    return "own";
  }

  throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
}

async function tryLoadArchivedDentist<T>(
  ctx: DentistReadCtx,
  dentistId: Id<"dentists">,
  build: (
    ctx: DentistReadCtx,
    dentist: DentistDoc,
    member: Doc<"clinicMembers">,
  ) => Promise<T>,
): Promise<T | null> {
  try {
    const { dentist, member } = await requireDentistMemberForClinic(
      ctx,
      ctx.clinicId,
      dentistId,
      { includeArchived: true },
    );
    return await build(ctx, dentist, member);
  } catch (error) {
    if (error instanceof AppError) {
      return null;
    }

    throw error;
  }
}

function matchesDentistSearch(dentist: DentistDto, search: string | undefined) {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  return (
    searchTextIncludes(dentist.user.name, needle) ||
    searchTextIncludes(dentist.user.email, needle) ||
    searchTextIncludes(dentist.specialization, needle) ||
    searchTextIncludes(dentist.licenseNumber, needle)
  );
}

function compareDentists(
  left: DentistDto,
  right: DentistDto,
  sortBy: "name" | "commissionRate" | "createdAt" | undefined,
  sortOrder: "asc" | "desc" | undefined,
) {
  const direction = sortOrder === "asc" ? 1 : -1;

  switch (sortBy) {
    case "commissionRate":
      return (left.commissionRate - right.commissionRate) * direction;
    case "name":
      return left.user.name.localeCompare(right.user.name) * direction;
    case "createdAt":
    default:
      return left.createdAt.localeCompare(right.createdAt) * direction;
  }
}

function ensureMustInclude<T extends { id: Id<"dentists"> }>(
  items: T[],
  filtered: T[],
  mustInclude: T | null,
) {
  if (mustInclude && !filtered.some((item) => item.id === mustInclude.id)) {
    return [mustInclude, ...filtered];
  }

  return filtered;
}

async function buildDentistDtos(ctx: DentistReadCtx, dentists: DentistDoc[]) {
  return await Promise.all(
    dentists.map(async (dentist) => {
      const member = await ctx.db.get(dentist.memberId);
      if (!member || member.clinicId !== ctx.clinicId) {
        throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
      }

      return toDentistDto(ctx, dentist, member);
    }),
  );
}

export async function queryDentistListPage(
  ctx: DentistReadCtx,
  args: {
    page?: number;
    limit?: number;
    search?: string;
    specialization?: string;
    hasCommission?: string;
    sortBy?: "name" | "commissionRate" | "createdAt";
    sortOrder?: "asc" | "desc";
    mustInclude?: Id<"dentists">;
  },
) {
  const page = clampPage(args.page);
  const limit = clampLimit(args.limit, 20);
  const dentists = await buildDentistDtos(ctx, await listLiveDentists(ctx));

  let filtered = dentists.filter((dentist) =>
    matchesDentistSearch(dentist, args.search),
  );

  if (args.specialization) {
    const specialization = args.specialization.trim().toLowerCase();
    filtered = filtered.filter(
      (dentist) =>
        (dentist.specialization ?? "").trim().toLowerCase() === specialization,
    );
  }

  if (args.hasCommission === "true") {
    filtered = filtered.filter((dentist) => dentist.commissionRate > 0);
  } else if (args.hasCommission === "false") {
    filtered = filtered.filter((dentist) => dentist.commissionRate <= 0);
  }

  if (args.mustInclude) {
    filtered = ensureMustInclude(
      dentists,
      filtered,
      dentists.find((dentist) => dentist.id === args.mustInclude) ??
        (await tryLoadArchivedDentist(ctx, args.mustInclude, toDentistDto)),
    );
  }

  filtered.sort((left, right) =>
    compareDentists(left, right, args.sortBy, args.sortOrder),
  );

  return paginate(filtered, page, limit);
}

export async function queryDentistSummaryPage(
  ctx: DentistReadCtx,
  args: {
    page?: number;
    limit?: number;
    search?: string;
    mustInclude?: Id<"dentists">;
  },
) {
  const scope = resolveDentistSummaryScope(ctx);
  const page = clampPage(args.page);
  const limit = clampLimit(args.limit, 20);
  const liveDentists = await listLiveDentists(ctx);
  const scopedDentists =
    scope === "own"
      ? liveDentists.filter((dentist) => dentist._id === ctx.dentistId)
      : liveDentists;
  const dentists = await Promise.all(
    scopedDentists.map(async (dentist) => {
      const member = await ctx.db.get(dentist.memberId);
      if (!member || member.clinicId !== ctx.clinicId) {
        throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
      }

      return toDentistSummaryDto(ctx, dentist, member);
    }),
  );

  const needle = normalizeSearchTerm(args.search);
  let filtered: DentistSummaryDto[] =
    needle === null
      ? dentists
      : dentists.filter(
          (dentist) =>
            searchTextIncludes(dentist.user.name, needle) ||
            searchTextIncludes(dentist.specialization, needle),
        );

  if (args.mustInclude) {
    filtered = ensureMustInclude(
      dentists,
      filtered,
      dentists.find((dentist) => dentist.id === args.mustInclude) ??
        (scope === "all"
          ? await tryLoadArchivedDentist(
              ctx,
              args.mustInclude,
              toDentistSummaryDto,
            )
          : null),
    );
  }

  filtered.sort((left, right) =>
    left.user.name.localeCompare(right.user.name),
  );

  return paginate(filtered, page, limit);
}

export async function getDentistDto(
  ctx: DentistReadCtx,
  dentistId: Id<"dentists">,
) {
  const { dentist, member } = await requireDentistMemberForClinic(
    ctx,
    ctx.clinicId,
    dentistId,
  );

  return toDentistDto(ctx, dentist, member);
}

export async function createDentist(
  ctx: DentistWriteCtx,
  args: {
    memberId: Id<"clinicMembers">;
    licenseNumber?: string | null;
    specialization?: string | null;
  },
) {
  const member = await loadClinicMemberById(ctx, ctx.clinicId, args.memberId);
  if (!member || !isActiveMember(member)) {
    throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
  }

  const timestamp = now();
  const dentistId = await insertDefaultDentistForMember(ctx, {
    memberId: args.memberId,
    at: timestamp,
    licenseNumber: normalizeOptionalDentistField(
      args.licenseNumber ?? undefined,
    ),
    specialization: normalizeOptionalDentistField(
      args.specialization ?? undefined,
    ),
  });

  return getDentistDto(ctx, dentistId);
}

export async function updateDentist(
  ctx: DentistWriteCtx,
  args: {
    dentistId: Id<"dentists">;
    licenseNumber?: string | null;
    specialization?: string | null;
    commissionRate?: number;
    color?: string;
  },
) {
  const { dentist, member } = await requireDentistMemberForClinic(
    ctx,
    ctx.clinicId,
    args.dentistId,
  );

  await ctx.db.patch(dentist._id, {
    ...(args.licenseNumber !== undefined
      ? {
          licenseNumber: normalizeOptionalDentistField(
            args.licenseNumber ?? undefined,
          ),
        }
      : {}),
    ...(args.specialization !== undefined
      ? {
          specialization: normalizeOptionalDentistField(
            args.specialization ?? undefined,
          ),
        }
      : {}),
    ...(args.commissionRate !== undefined
      ? { commissionRate: args.commissionRate }
      : {}),
    ...(args.color !== undefined ? { color: args.color } : {}),
    updatedAt: now(),
  });

  const refreshed = await ctx.db.get(dentist._id);
  if (!refreshed) {
    throw new AppError(ERROR_CODES.DENTIST_NOT_FOUND);
  }

  return toDentistDto(ctx, refreshed, member);
}

export async function listEligibleDentistMembers(ctx: DentistReadCtx) {
  const members = await listClinicMembers(ctx);
  const rows = await Promise.all(
    members.map(async (member) => {
      const [user, role, dentist] = await Promise.all([
        ctx.db.get(member.userId),
        ctx.db.get(member.roleId),
        findDentistByMember(ctx, member._id),
      ]);

      if (dentist) {
        return null;
      }

      return {
        memberId: member._id,
        userId: member.userId,
        role: role?.name ?? getMemberStatus(member),
        user: {
          id: member.userId,
          name: formatUserDisplayName(user),
          email: user?.email ?? "",
          image: user?.image ?? null,
        },
      };
    }),
  );

  return rows.filter(isDefined);
}

export async function promoteMemberToDentist(
  ctx: DentistWriteCtx,
  memberId: Id<"clinicMembers">,
) {
  const member = await loadClinicMemberById(ctx, ctx.clinicId, memberId);
  if (!member || !isActiveMember(member)) {
    throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
  }

  const currentRole = await ctx.db.get(member.roleId);
  if (currentRole?.name === "member") {
    const dentistRoleId = await getSystemRoleIdByName(
      ctx,
      SYSTEM_ROLES.DENTIST,
    );
    await ctx.db.patch(member._id, { roleId: dentistRoleId });
  }

  const dentistId = await insertDefaultDentistForMember(ctx, {
    memberId,
    at: now(),
  });

  return getDentistDto(ctx, dentistId);
}

export async function getDentistSchedule(
  ctx: DentistReadCtx,
  args: {
    dentistId: Id<"dentists">;
    startDate?: string | null;
    endDate?: string | null;
  },
) {
  const { dentist } = await requireDentistMemberForClinic(
    ctx,
    ctx.clinicId,
    args.dentistId,
  );
  const visits = await ctx.db
    .query("visits")
    .withIndex("by_dentist", (q) => q.eq("dentistId", dentist._id))
    .collect();

  const startMs = args.startDate ? Date.parse(args.startDate) : null;
  const endMs = args.endDate ? Date.parse(args.endDate) : null;
  const rangeStart =
    startMs !== null && Number.isFinite(startMs) ? startMs : null;
  const rangeEnd = endMs !== null && Number.isFinite(endMs) ? endMs : null;

  const slots = await Promise.all(
    visits
      .filter((visit) => visit.deletedAt === undefined)
      .filter((visit) => {
        const scheduledAt = visit.scheduledAt;
        if (typeof scheduledAt !== "number") {
          return false;
        }
        if (rangeStart !== null && scheduledAt < rangeStart) {
          return false;
        }
        if (rangeEnd !== null && scheduledAt > rangeEnd) {
          return false;
        }

        return true;
      })
      .map(async (visit) => {
        const patient = await ctx.db.get(visit.patientId);

        return {
          visitId: visit._id,
          patientId: visit.patientId,
          patientName: patient?.fullName ?? "Patient",
          scheduledAt: toIsoTimestamp(visit.scheduledAt),
          endTime: toIsoTimestamp(visit.endTime),
          status: visit.status,
          title: visit.title ?? null,
        };
      }),
  );

  return {
    dentistId: dentist._id,
    slots,
  };
}
