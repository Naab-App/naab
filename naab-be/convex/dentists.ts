import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
  type ClinicMutationCtx,
  type ClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { buildMeta, clampLimit, clampPage, isDefined } from "./lib/listing";
import { PERMISSIONS, SYSTEM_ROLES } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { findDentistByMember } from "./model/authz/dentist";
import { hasAllPermissions, hasPermission } from "./model/authz/permissions";
import { now } from "./model/clinical/common";
import { insertDefaultDentistForMember } from "./model/dentistProfile";
import {
  getMemberStatus,
  isActiveMember,
  loadClinicMemberById,
} from "./model/authz/membership";
import { getSystemRoleIdByName } from "./model/authz/roles";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";
import { formatUserDisplayName } from "./model/users";

type DentistCtx = ClinicQueryCtx | ClinicMutationCtx;
type DentistDoc = Doc<"dentists">;
type DentistSummaryScope = "all" | "own";

interface DentistLoadOptions {
  includeArchived?: boolean;
}

function toIsoTimestamp(value: number): string {
  return new Date(value).toISOString();
}

function normalizeOptionalString(value: string | undefined | null) {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : undefined;
}

async function listClinicMembers(ctx: DentistCtx) {
  return (
    await ctx.db
      .query("clinicMembers")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect()
  ).filter(
    (member) => member.deletedAt === undefined && isActiveMember(member),
  );
}

async function loadDentistForClinic(
  ctx: DentistCtx,
  dentistId: Id<"dentists">,
  options?: DentistLoadOptions,
): Promise<DentistDoc> {
  const dentist = await ctx.db.get(dentistId);
  if (
    !dentist ||
    (!options?.includeArchived && dentist.deletedAt !== undefined)
  ) {
    throw new AppError(ERROR_CODES.DENTIST_NOT_FOUND);
  }

  const member = await ctx.db.get(dentist.memberId);
  if (
    !member ||
    member.clinicId !== ctx.clinicId ||
    (!options?.includeArchived && member.deletedAt !== undefined)
  ) {
    throw new AppError(ERROR_CODES.DENTIST_NOT_FOUND);
  }

  return dentist;
}

async function buildDentistDto(
  ctx: DentistCtx,
  dentist: DentistDoc,
  options?: DentistLoadOptions,
) {
  const member = await ctx.db.get(dentist.memberId);
  if (
    !member ||
    member.clinicId !== ctx.clinicId ||
    (!options?.includeArchived && member.deletedAt !== undefined)
  ) {
    throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
  }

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
    createdAt: toIsoTimestamp(dentist.createdAt),
    updatedAt: toIsoTimestamp(dentist.updatedAt),
  };
}

async function buildDentistSummaryDto(
  ctx: DentistCtx,
  dentist: DentistDoc,
  options?: DentistLoadOptions,
) {
  const full = await buildDentistDto(ctx, dentist, options);

  return {
    id: full.id,
    memberId: full.memberId,
    userId: full.userId,
    specialization: full.specialization,
    color: full.color,
    isArchived: full.isArchived,
    user: {
      id: full.user.id,
      name: full.user.name,
      image: full.user.image,
    },
  };
}

async function listLiveDentists(ctx: DentistCtx) {
  const members = await listClinicMembers(ctx);
  const dentists = await Promise.all(
    members.map((member) => findDentistByMember(ctx, member._id)),
  );

  return dentists.filter(isDefined);
}

function resolveDentistSummaryScope(ctx: DentistCtx): DentistSummaryScope {
  if (
    hasPermission(ctx.permissions, PERMISSIONS.DENTISTS_READ) ||
    hasPermission(ctx.permissions, PERMISSIONS.STAFF_READ) ||
    hasAllPermissions(ctx.permissions, [
      PERMISSIONS.OTHER_VISITS_READ,
      PERMISSIONS.OTHER_TREATMENT_PLANS_READ,
    ])
  ) {
    return "all";
  }

  if (
    ctx.dentistId !== null &&
    hasAllPermissions(ctx.permissions, [
      PERMISSIONS.MY_VISITS_READ,
      PERMISSIONS.MY_TREATMENT_PLANS_READ,
    ])
  ) {
    return "own";
  }

  throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
}

async function buildArchivedDentistDto(
  ctx: DentistCtx,
  dentistId: Id<"dentists">,
) {
  try {
    const dentist = await loadDentistForClinic(ctx, dentistId, {
      includeArchived: true,
    });

    return await buildDentistDto(ctx, dentist, { includeArchived: true });
  } catch (error) {
    if (error instanceof AppError) {
      return null;
    }

    throw error;
  }
}

async function buildArchivedDentistSummaryDto(
  ctx: DentistCtx,
  dentistId: Id<"dentists">,
) {
  try {
    const dentist = await loadDentistForClinic(ctx, dentistId, {
      includeArchived: true,
    });

    return await buildDentistSummaryDto(ctx, dentist, {
      includeArchived: true,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return null;
    }

    throw error;
  }
}

function matchesDentistSearch(
  dentist: Awaited<ReturnType<typeof buildDentistDto>>,
  search: string | undefined,
) {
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
  left: Awaited<ReturnType<typeof buildDentistDto>>,
  right: Awaited<ReturnType<typeof buildDentistDto>>,
  sortBy: "name" | "phone" | "commissionRate" | "createdAt" | undefined,
  sortOrder: "asc" | "desc" | undefined,
) {
  const direction = sortOrder === "asc" ? 1 : -1;

  switch (sortBy) {
    case "commissionRate":
      return (left.commissionRate - right.commissionRate) * direction;
    case "phone":
      return (left.phone ?? "").localeCompare(right.phone ?? "") * direction;
    case "name":
      return left.user.name.localeCompare(right.user.name) * direction;
    case "createdAt":
    default:
      return left.createdAt.localeCompare(right.createdAt) * direction;
  }
}

export const list = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    specialization: v.optional(v.string()),
    hasCommission: v.optional(v.string()),
    sortBy: v.optional(
      v.union(
        v.literal("name"),
        v.literal("phone"),
        v.literal("commissionRate"),
        v.literal("createdAt"),
      ),
    ),
    sortOrder: v.optional(sortOrderValidator),
    mustInclude: v.optional(v.id("dentists")),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_READ);

    const page = clampPage(args.page);
    const limit = clampLimit(args.limit, 20);
    const dentists = await Promise.all(
      (await listLiveDentists(ctx)).map((dentist) =>
        buildDentistDto(ctx, dentist),
      ),
    );

    let filtered = dentists.filter((dentist) =>
      matchesDentistSearch(dentist, args.search),
    );

    if (args.specialization) {
      const specialization = args.specialization.trim().toLowerCase();
      filtered = filtered.filter(
        (dentist) =>
          (dentist.specialization ?? "").trim().toLowerCase() ===
          specialization,
      );
    }

    if (args.hasCommission === "true") {
      filtered = filtered.filter((dentist) => dentist.commissionRate > 0);
    } else if (args.hasCommission === "false") {
      filtered = filtered.filter((dentist) => dentist.commissionRate <= 0);
    }

    if (args.mustInclude) {
      const mustInclude =
        dentists.find((dentist) => dentist.id === args.mustInclude) ??
        (await buildArchivedDentistDto(ctx, args.mustInclude));
      if (
        mustInclude &&
        !filtered.some((dentist) => dentist.id === mustInclude.id)
      ) {
        filtered = [mustInclude, ...filtered];
      }
    }

    filtered.sort((left, right) =>
      compareDentists(left, right, args.sortBy, args.sortOrder),
    );

    const total = filtered.length;
    const start = (page - 1) * limit;

    return {
      data: filtered.slice(start, start + limit),
      meta: buildMeta(total, page, limit),
    };
  },
});

export const summary = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    mustInclude: v.optional(v.id("dentists")),
  },
  handler: async (ctx, args) => {
    const scope = resolveDentistSummaryScope(ctx);

    const page = clampPage(args.page);
    const limit = clampLimit(args.limit, 20);
    const liveDentists = await listLiveDentists(ctx);
    const scopedDentists =
      scope === "own"
        ? liveDentists.filter((dentist) => dentist._id === ctx.dentistId)
        : liveDentists;
    const dentists = await Promise.all(
      scopedDentists.map((dentist) => buildDentistSummaryDto(ctx, dentist)),
    );

    const needle = normalizeSearchTerm(args.search);
    let filtered =
      needle === null
        ? dentists
        : dentists.filter(
            (dentist) =>
              searchTextIncludes(dentist.user.name, needle) ||
              searchTextIncludes(dentist.specialization, needle),
          );

    if (args.mustInclude) {
      const mustInclude =
        dentists.find((dentist) => dentist.id === args.mustInclude) ??
        (scope === "all"
          ? await buildArchivedDentistSummaryDto(ctx, args.mustInclude)
          : null);
      if (
        mustInclude &&
        !filtered.some((dentist) => dentist.id === mustInclude.id)
      ) {
        filtered = [mustInclude, ...filtered];
      }
    }

    filtered.sort((left, right) =>
      left.user.name.localeCompare(right.user.name),
    );

    const total = filtered.length;
    const start = (page - 1) * limit;

    return {
      data: filtered.slice(start, start + limit),
      meta: buildMeta(total, page, limit),
    };
  },
});

export const get = clinicQuery({
  args: {
    dentistId: v.id("dentists"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_READ);
    return await buildDentistDto(
      ctx,
      await loadDentistForClinic(ctx, args.dentistId),
    );
  },
});

export const create = clinicMutation({
  args: {
    memberId: v.id("clinicMembers"),
    licenseNumber: v.optional(v.union(v.string(), v.null())),
    specialization: v.optional(v.union(v.string(), v.null())),
    phone: v.optional(v.union(v.string(), v.null())),
    bio: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_CREATE);

    const member = await loadClinicMemberById(ctx, ctx.clinicId, args.memberId);
    if (!member || !isActiveMember(member)) {
      throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }

    const timestamp = now();
    const dentistId = await insertDefaultDentistForMember(ctx, {
      memberId: args.memberId,
      at: timestamp,
      licenseNumber: normalizeOptionalString(args.licenseNumber ?? undefined),
      specialization: normalizeOptionalString(args.specialization ?? undefined),
    });

    return await buildDentistDto(
      ctx,
      await loadDentistForClinic(ctx, dentistId),
    );
  },
});

export const update = clinicMutation({
  args: {
    dentistId: v.id("dentists"),
    licenseNumber: v.optional(v.union(v.string(), v.null())),
    specialization: v.optional(v.union(v.string(), v.null())),
    phone: v.optional(v.union(v.string(), v.null())),
    bio: v.optional(v.union(v.string(), v.null())),
    commissionRate: v.optional(v.number()),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_UPDATE);

    const dentist = await loadDentistForClinic(ctx, args.dentistId);

    await ctx.db.patch(dentist._id, {
      ...(args.licenseNumber !== undefined
        ? {
            licenseNumber: normalizeOptionalString(
              args.licenseNumber ?? undefined,
            ),
          }
        : {}),
      ...(args.specialization !== undefined
        ? {
            specialization: normalizeOptionalString(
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

    return await buildDentistDto(
      ctx,
      await loadDentistForClinic(ctx, dentist._id),
    );
  },
});

export const remove = clinicMutation({
  args: {
    dentistId: v.id("dentists"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_DELETE);

    const dentist = await loadDentistForClinic(ctx, args.dentistId);
    await ctx.db.patch(dentist._id, {
      deletedAt: now(),
      updatedAt: now(),
    });

    return { dentistId: dentist._id };
  },
});

export const restore = clinicMutation({
  args: {
    dentistId: v.id("dentists"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_UPDATE);

    const dentist = await ctx.db.get(args.dentistId);
    if (!dentist) {
      throw new AppError(ERROR_CODES.DENTIST_NOT_FOUND);
    }

    const member = await ctx.db.get(dentist.memberId);
    if (
      !member ||
      member.deletedAt !== undefined ||
      member.clinicId !== ctx.clinicId
    ) {
      throw new AppError(ERROR_CODES.DENTIST_NOT_FOUND);
    }

    await ctx.db.patch(dentist._id, {
      deletedAt: undefined,
      updatedAt: now(),
    });

    return await buildDentistDto(
      ctx,
      await loadDentistForClinic(ctx, dentist._id),
    );
  },
});

export const eligibleMembers = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_READ);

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
  },
});

export const promoteMember = clinicMutation({
  args: {
    memberId: v.id("clinicMembers"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_CREATE);

    const member = await loadClinicMemberById(ctx, ctx.clinicId, args.memberId);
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

    const timestamp = now();
    const dentistId = await insertDefaultDentistForMember(ctx, {
      memberId: args.memberId,
      at: timestamp,
    });

    return await buildDentistDto(
      ctx,
      await loadDentistForClinic(ctx, dentistId),
    );
  },
});

export const getSchedule = clinicQuery({
  args: {
    dentistId: v.id("dentists"),
    startDate: v.optional(v.union(v.string(), v.null())),
    endDate: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_READ);

    const dentist = await loadDentistForClinic(ctx, args.dentistId);
    const visits = await ctx.db
      .query("visits")
      .withIndex("by_dentist", (q) => q.eq("dentistId", dentist._id))
      .collect();

    const startMs = args.startDate ? Date.parse(args.startDate) : null;
    const endMs = args.endDate ? Date.parse(args.endDate) : null;

    const slots = await Promise.all(
      visits
        .filter((visit) => visit.deletedAt === undefined)
        .filter((visit) => {
          if (typeof visit.scheduledAt !== "number") {
            return false;
          }
          if (
            startMs !== null &&
            Number.isFinite(startMs) &&
            visit.scheduledAt < startMs
          ) {
            return false;
          }
          if (
            endMs !== null &&
            Number.isFinite(endMs) &&
            visit.scheduledAt > endMs
          ) {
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
            scheduledAt:
              typeof visit.scheduledAt === "number"
                ? toIsoTimestamp(visit.scheduledAt)
                : null,
            endTime: null,
            status: visit.status,
            title: visit.title ?? null,
          };
        }),
    );

    return {
      dentistId: dentist._id,
      slots,
    };
  },
});
