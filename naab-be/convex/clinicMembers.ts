import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
  type ClinicMutationCtx,
  type ClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  type BackendFilterRule,
  compareStrings,
  isDefined,
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type SortOrder,
} from "./lib/listing";
import { PERMISSIONS, SYSTEM_ROLES } from "./lib/rbac/constants";
import { sortOrderValidator as staffSortOrderValidator } from "./lib/validators";
import { findDentistByMember } from "./model/authz/dentist";
import {
  getMemberStatus,
  loadClinicMemberById,
} from "./model/authz/membership";
import { loadRoleForClinic } from "./model/authz/roles";
import { insertDefaultDentistForMember } from "./model/dentistProfile";
import {
  cancelMemberInvitation,
  createMemberInvitation,
} from "./model/invitations";
import {
  notifyClinicAdminsOfStaffChange,
  notifyClinicInvited,
} from "./model/notifications";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";
import { refreshStaffMemberSearchText } from "./model/staffSearch";
import { formatUserDisplayName } from "./model/users";

type StaffRoleFilter =
  | "owner"
  | "admin"
  | "dentist"
  | "receptionist"
  | "member";
type StaffSortBy = "commissionRate" | "createdAt" | "email" | "name" | "role";

const staffRoleValidator = v.union(
  v.literal("owner"),
  v.literal("admin"),
  v.literal("dentist"),
  v.literal("receptionist"),
  v.literal("member"),
);
const staffSortByValidator = v.union(
  v.literal("commissionRate"),
  v.literal("createdAt"),
  v.literal("email"),
  v.literal("name"),
  v.literal("role"),
);
async function buildStaffRow(
  ctx: ClinicQueryCtx | ClinicMutationCtx,
  member: Doc<"clinicMembers">,
) {
  const [user, role, dentist, overrides] = await Promise.all([
    ctx.db.get(member.userId),
    ctx.db.get(member.roleId),
    findDentistByMember(ctx, member._id),
    ctx.db
      .query("memberPermissionOverrides")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .collect(),
  ]);

  const overrideDetails = await Promise.all(
    overrides.map(async (override) => {
      const permission = await ctx.db.get(override.permissionId);
      if (!permission) {
        return null;
      }

      return {
        id: override._id,
        permission: permission.name,
        effect: override.effect,
      };
    }),
  );

  return {
    memberId: member._id,
    userId: member.userId,
    user,
    roleId: member.roleId,
    role: role?.name ?? null,
    status: getMemberStatus(member),
    invitedBy: member.invitedBy ?? null,
    invitedAt: member.invitedAt ?? null,
    acceptedAt: member.acceptedAt ?? null,
    joinedAt: member.joinedAt,
    dentistId: dentist?._id ?? null,
    color: dentist?.color ?? null,
    commissionRate: dentist?.commissionRate ?? null,
    overrides: overrideDetails.filter(isDefined),
  };
}

async function clearMemberPermissionOverrides(
  ctx: Pick<ClinicMutationCtx, "db">,
  memberId: Doc<"clinicMembers">["_id"],
) {
  const overrides = await ctx.db
    .query("memberPermissionOverrides")
    .withIndex("by_member", (q) => q.eq("memberId", memberId))
    .collect();

  for (const override of overrides) {
    await ctx.db.delete(override._id);
  }
}

type StaffListRow = Awaited<ReturnType<typeof buildStaffRow>>;

function getStaffName(row: StaffListRow): string {
  if (!row.user) {
    return "";
  }

  const displayName = formatUserDisplayName(row.user).trim();
  if (displayName.length > 0) {
    return displayName;
  }

  return row.user?.email?.trim() ?? "";
}

function getStaffEmail(row: StaffListRow): string {
  return row.user?.email?.trim() ?? "";
}

function toStaffRole(value: string | null | undefined): StaffRoleFilter {
  switch (value?.trim().toLowerCase()) {
    case "owner":
      return "owner";
    case "admin":
      return "admin";
    case "dentist":
      return "dentist";
    case "receptionist":
      return "receptionist";
    default:
      return "member";
  }
}

function getStaffCreatedAt(row: StaffListRow): number {
  return row.acceptedAt ?? row.invitedAt ?? row.joinedAt;
}

function matchesStaffRole(
  row: StaffListRow,
  role: StaffRoleFilter | undefined,
): boolean {
  if (!role) {
    return true;
  }

  if (role === "dentist") {
    return toStaffRole(row.role) === "dentist" || row.dentistId !== null;
  }

  return toStaffRole(row.role) === role;
}

function matchesStaffSearch(
  row: StaffListRow,
  search: string | undefined,
): boolean {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  return [getStaffName(row), getStaffEmail(row), toStaffRole(row.role)].some(
    (value) => searchTextIncludes(value, needle),
  );
}

function matchesStaffFilterRule(
  row: StaffListRow,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "name":
      return matchesStringRule(getStaffName(row), rule.operator, rule.value);
    case "email":
      return matchesStringRule(getStaffEmail(row), rule.operator, rule.value);
    case "role":
      return matchesStringRule(
        toStaffRole(row.role),
        rule.operator,
        rule.value,
      );
    case "commissionRate":
      return matchesNumberRule(row.commissionRate, rule.operator, rule.value);
    case "createdAt":
      return matchesDateRule(
        new Date(getStaffCreatedAt(row)).toISOString(),
        rule.operator,
        rule.value,
      );
    default:
      return true;
  }
}

function compareStaffRows(
  left: StaffListRow,
  right: StaffListRow,
  sortBy: StaffSortBy,
  sortOrder: SortOrder,
): number {
  switch (sortBy) {
    case "name":
      return compareStrings(getStaffName(left), getStaffName(right), sortOrder);
    case "email":
      return compareStrings(
        getStaffEmail(left),
        getStaffEmail(right),
        sortOrder,
      );
    case "role":
      return compareStrings(
        toStaffRole(left.role),
        toStaffRole(right.role),
        sortOrder,
      );
    case "commissionRate": {
      const diff = (left.commissionRate ?? 0) - (right.commissionRate ?? 0);
      return sortOrder === "asc" ? diff : -diff;
    }
    case "createdAt":
    default: {
      const diff = getStaffCreatedAt(left) - getStaffCreatedAt(right);
      return sortOrder === "asc" ? diff : -diff;
    }
  }
}

export const list = clinicQuery({
  args: {
    role: v.optional(staffRoleValidator),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    sortBy: v.optional(staffSortByValidator),
    sortOrder: v.optional(staffSortOrderValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STAFF_READ);
    const searchTerm = normalizeSearchTerm(args.search);
    const members = searchTerm
      ? await ctx.db
          .query("clinicMembers")
          .withSearchIndex("search_text", (q) =>
            q
              .search("searchText", searchTerm)
              .eq("clinicId", ctx.clinicId)
              .eq("deletedAt", undefined),
          )
          .collect()
      : await ctx.db
          .query("clinicMembers")
          .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
          .collect();

    const activeMembers = members.filter(
      (member) => member.deletedAt === undefined,
    );
    const filterNode = parseFilterNode(args.filter);
    const rows = await Promise.all(
      activeMembers.map((member) => buildStaffRow(ctx, member)),
    );
    const filtered = rows.filter(
      (row) =>
        matchesStaffRole(row, args.role) &&
        (searchTerm !== null || matchesStaffSearch(row, args.search)) &&
        matchesFilterNode(row, filterNode, matchesStaffFilterRule),
    );

    const sortBy = args.sortBy ?? "createdAt";
    const sortOrder =
      args.sortOrder ?? (args.sortBy === undefined ? "desc" : "asc");

    return [...filtered].sort((left, right) =>
      compareStaffRows(left, right, sortBy, sortOrder),
    );
  },
});

export const updateRole = clinicMutation({
  args: {
    memberId: v.id("clinicMembers"),
    roleId: v.id("roles"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STAFF_MANAGE);
    const member = await loadClinicMemberById(ctx, ctx.clinicId, args.memberId);
    if (!member) {
      throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }

    const [currentRole, nextRole] = await Promise.all([
      ctx.db.get(member.roleId),
      loadRoleForClinic(ctx, ctx.clinicId, args.roleId),
    ]);

    if (currentRole?.name === SYSTEM_ROLES.OWNER) {
      throw new AppError(ERROR_CODES.OWNER_ROLE_LOCKED);
    }

    if (nextRole.name === SYSTEM_ROLES.OWNER) {
      throw new AppError(ERROR_CODES.OWNER_ROLE_LOCKED);
    }

    if (member.roleId !== nextRole._id) {
      await ctx.db.patch(member._id, { roleId: nextRole._id });
      await clearMemberPermissionOverrides(ctx, member._id);
      await refreshStaffMemberSearchText(ctx, member._id);
    }

    if (nextRole.name === SYSTEM_ROLES.DENTIST) {
      await insertDefaultDentistForMember(ctx, {
        memberId: member._id,
        at: Date.now(),
      });
    }

    const updatedMember = await loadClinicMemberById(
      ctx,
      ctx.clinicId,
      member._id,
    );
    if (!updatedMember) {
      throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }

    return await buildStaffRow(ctx, updatedMember);
  },
});

export const remove = clinicMutation({
  args: {
    memberId: v.id("clinicMembers"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STAFF_MANAGE);
    const member = await loadClinicMemberById(ctx, ctx.clinicId, args.memberId);
    if (!member) {
      throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }

    const role = await ctx.db.get(member.roleId);
    if (role?.name === SYSTEM_ROLES.OWNER) {
      throw new AppError(ERROR_CODES.OWNER_MEMBERSHIP_LOCKED);
    }

    const now = Date.now();
    await ctx.db.patch(member._id, { deletedAt: now });

    const removedUser = await ctx.db.get(member.userId);
    if (removedUser?.activeClinicId === ctx.clinicId) {
      await ctx.db.patch(member.userId, { activeClinicId: undefined });
    }

    const dentist = await findDentistByMember(ctx, member._id);
    if (dentist) {
      await ctx.db.patch(dentist._id, {
        deletedAt: now,
        updatedAt: now,
      });
    }

    await notifyClinicAdminsOfStaffChange(ctx, {
      clinicId: ctx.clinicId,
      actorUserId: ctx.userId,
      affectedUserId: member.userId,
      affectedUserName: formatUserDisplayName(removedUser),
      roleName: role?.name ?? null,
      changeType: "removed",
    });

    return { memberId: member._id };
  },
});

export const getContext = clinicQuery({
  args: {},
  handler: async (ctx) => ({
    role: ctx.roleName,
    permissions: [...ctx.permissions].sort(),
    isOwner: ctx.isOwner,
    dentistId: ctx.dentistId,
    dentistColor: ctx.dentistColor,
    commissionRate: ctx.commissionRate,
  }),
});

export const invite = clinicMutation({
  args: {
    email: v.string(),
    roleId: v.id("roles"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STAFF_INVITE);
    const result = await createMemberInvitation(ctx, {
      clinicId: ctx.clinicId,
      inviterId: ctx.userId,
      email: args.email,
      roleId: args.roleId,
    });

    const [clinic, inviter, role, invitedUser] = await Promise.all([
      ctx.db.get(ctx.clinicId),
      ctx.db.get(ctx.userId),
      ctx.db.get(args.roleId),
      ctx.db.get(result.userId),
    ]);
    if (clinic && invitedUser) {
      await notifyClinicInvited(ctx, {
        userId: result.userId,
        clinicId: ctx.clinicId,
        inviterUserId: ctx.userId,
        inviterName: formatUserDisplayName(inviter),
        clinicName: clinic.name,
        roleName: role?.name ?? null,
      });
    }

    const invitedMember = await loadClinicMemberById(
      ctx,
      ctx.clinicId,
      result.memberId,
    );
    if (!invitedMember) {
      throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }

    return await buildStaffRow(ctx, invitedMember);
  },
});

export const cancelInvite = clinicMutation({
  args: {
    memberId: v.id("clinicMembers"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STAFF_INVITE);
    return await cancelMemberInvitation(ctx, {
      clinicId: ctx.clinicId,
      memberId: args.memberId,
    });
  },
});
