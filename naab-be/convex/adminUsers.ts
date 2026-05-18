import {
  createAccount,
  getAuthSessionId,
  getAuthUserId,
  invalidateSessions,
} from "@convex-dev/auth/server";
import { sha256 as rawSha256 } from "@oslojs/crypto/sha2";
import { encodeHexLowerCase } from "@oslojs/encoding";
import type { GenericActionCtx, GenericDataModel } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { action, internalMutation, internalQuery } from "./_generated/server";
import {
  authedMutation,
  authedQuery,
  type AuthedMutationCtx,
  type AuthedQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { userIsSuperAdminOrTemporaryBootstrap } from "./model/superAdminBootstrap";
import {
  type BackendFilterRule,
  type SortOrder,
  buildMeta,
  clampLimit,
  clampPage,
  compareStrings,
  matchesBooleanRule,
  matchesFilterNode,
  matchesStringRule,
  parseFilterNode,
} from "./lib/listing";
import {
  DEFAULT_STARTER_TRIAL_PLAN,
  getCurrentClinicSubscription,
  hasSubscriptionAccess,
  type SubscriptionPlanId,
  type SubscriptionSourceId,
  type SubscriptionStateId,
  subscriptionPlanValidator,
  subscriptionSourceValidator,
  subscriptionStatusValidator,
} from "./lib/subscriptions";
import { sortOrderValidator } from "./lib/validators";
import { validatePasswordRequirements } from "./model/auth/password";
import { isActiveMember } from "./model/authz/membership";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";
import { formatUserDisplayName } from "./model/users";

type AdminUserReadCtx = Pick<AuthedQueryCtx | AuthedMutationCtx, "db">;

type AdminUserSortBy =
  | "joinedAt"
  | "lastSeenAt"
  | "name"
  | "email"
  | "isArchived";
type AdminUserAgeGroup = "new" | "old";

interface AdminUserFilterSubject {
  name: string;
  email: string | null;
  phone: string | null;
  joinedAt: string;
  isSuperAdmin: boolean;
  isArchived: boolean;
}

interface AdminUserClinicDto {
  id: Id<"clinics">;
  name: string;
  slug: string;
  isActive: boolean;
}

interface AdminUserSubscriptionDto {
  clinicId: Id<"clinics">;
  plan: SubscriptionPlanId;
  status: SubscriptionStateId;
  source: SubscriptionSourceId | null;
  trialEnd: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  isTrialExpired: boolean;
  isInGracePeriod: boolean;
  hasAccess: boolean;
}

interface AdminUserClinicListItemDto {
  id: Id<"clinics">;
  name: string;
  slug: string;
  isActive: boolean;
  isOwner: boolean;
  role: string | null;
  subscription: AdminUserSubscriptionDto | null;
}

interface AdminUserDto {
  id: Id<"users">;
  name: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  image: string | null;
  joinedAt: string;
  lastSeenAt: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  isSuperAdmin: boolean;
  isArchived: boolean;
  archivedAt: string | null;
  archiveReason: string | null;
  joinedClinicsCount: number;
  ownedClinicsCount: number;
  currentClinic: AdminUserClinicDto | null;
  subscription: AdminUserSubscriptionDto | null;
  clinics: AdminUserClinicListItemDto[];
}

const nullableStringValidator = v.union(v.string(), v.null());
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const IMPERSONATION_TICKET_MAX_AGE_MS = 1000 * 60 * 2;
const IMPERSONATION_SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 8;
const IMPERSONATION_TOKEN_BYTES = 32;
const subscriptionStateValidator = v.union(
  subscriptionStatusValidator,
  v.literal("none"),
);
const adminUserSortByValidator = v.union(
  v.literal("joinedAt"),
  v.literal("lastSeenAt"),
  v.literal("name"),
  v.literal("email"),
  v.literal("isArchived"),
);
const adminUserAgeGroupValidator = v.union(v.literal("new"), v.literal("old"));

const adminUserClinicValidator = v.union(
  v.object({
    id: v.id("clinics"),
    name: v.string(),
    slug: v.string(),
    isActive: v.boolean(),
  }),
  v.null(),
);

const adminUserSubscriptionValidator = v.union(
  v.object({
    clinicId: v.id("clinics"),
    plan: subscriptionPlanValidator,
    status: subscriptionStateValidator,
    source: v.union(subscriptionSourceValidator, v.null()),
    trialEnd: nullableStringValidator,
    periodEnd: nullableStringValidator,
    cancelAtPeriodEnd: v.boolean(),
    isTrialExpired: v.boolean(),
    isInGracePeriod: v.boolean(),
    hasAccess: v.boolean(),
  }),
  v.null(),
);

const adminUserClinicListItemValidator = v.object({
  id: v.id("clinics"),
  name: v.string(),
  slug: v.string(),
  isActive: v.boolean(),
  isOwner: v.boolean(),
  role: v.union(v.string(), v.null()),
  subscription: adminUserSubscriptionValidator,
});

const adminUserValidator = v.object({
  id: v.id("users"),
  name: v.string(),
  firstName: nullableStringValidator,
  lastName: nullableStringValidator,
  email: nullableStringValidator,
  phone: nullableStringValidator,
  image: nullableStringValidator,
  joinedAt: v.string(),
  lastSeenAt: nullableStringValidator,
  emailVerified: v.boolean(),
  phoneVerified: v.boolean(),
  isSuperAdmin: v.boolean(),
  isArchived: v.boolean(),
  archivedAt: nullableStringValidator,
  archiveReason: nullableStringValidator,
  joinedClinicsCount: v.number(),
  ownedClinicsCount: v.number(),
  currentClinic: adminUserClinicValidator,
  subscription: adminUserSubscriptionValidator,
  clinics: v.array(adminUserClinicListItemValidator),
});

const listMetaValidator = v.object({
  total: v.number(),
  page: v.number(),
  limit: v.number(),
  totalPages: v.number(),
  hasNextPage: v.boolean(),
  hasPrevPage: v.boolean(),
});
const createImpersonationTicketValidator = v.object({
  ticket: v.string(),
});
const consumeImpersonationTicketValidator = v.object({
  userId: v.id("users"),
  sessionId: v.id("authSessions"),
});
const currentImpersonationValidator = v.union(
  v.object({
    adminUserId: v.id("users"),
    adminName: v.string(),
    targetUserId: v.id("users"),
    clinicId: v.id("clinics"),
    startedAt: v.number(),
  }),
  v.null(),
);

function encodeTokenBytes(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function generateImpersonationTicket(): string {
  const bytes = new Uint8Array(IMPERSONATION_TOKEN_BYTES);
  crypto.getRandomValues(bytes);

  return encodeTokenBytes(bytes);
}

function sha256(input: string): string {
  return encodeHexLowerCase(rawSha256(new TextEncoder().encode(input)));
}

function assertSuperAdmin(ctx: { currentUser: { isSuperAdmin?: boolean } }) {
  if (!ctx.currentUser.isSuperAdmin) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

function requireAdminCreatedNamePart(
  value: string,
  part: "first" | "last",
): string {
  const trimmed = value.trim();
  if (trimmed.length < 2) {
    throw new AppError(
      part === "first"
        ? ERROR_CODES.FIRST_NAME_REQUIRED
        : ERROR_CODES.LAST_NAME_REQUIRED,
    );
  }
  if (trimmed.length > 50) {
    throw new AppError(ERROR_CODES.NAME_LENGTH_INVALID);
  }

  return trimmed;
}

export const internalAssertSuperAdmin = internalQuery({
  args: {
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!userIsSuperAdminOrTemporaryBootstrap(user)) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    return null;
  },
});

export const internalAssertNewUserEmailAvailable = internalQuery({
  args: {
    email: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const existingUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();
    if (existingUser !== null) {
      throw new AppError(ERROR_CODES.ACCOUNT_ALREADY_EXISTS);
    }
    const account = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "password").eq("providerAccountId", email),
      )
      .unique();
    if (account !== null) {
      throw new AppError(ERROR_CODES.ACCOUNT_ALREADY_EXISTS);
    }

    return null;
  },
});

export const createVerifiedPasswordUser = action({
  args: {
    firstName: v.string(),
    lastName: v.string(),
    email: v.string(),
    password: v.string(),
  },
  returns: v.object({
    userId: v.id("users"),
  }),
  handler: async (ctx, args) => {
    const adminUserId = await getAuthUserId(ctx);
    if (!adminUserId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    await ctx.runQuery(internal.adminUsers.internalAssertSuperAdmin, {
      userId: adminUserId,
    });
    const email = args.email.trim().toLowerCase();
    const firstName = requireAdminCreatedNamePart(args.firstName, "first");
    const lastName = requireAdminCreatedNamePart(args.lastName, "last");
    validatePasswordRequirements(args.password);
    await ctx.runQuery(
      internal.adminUsers.internalAssertNewUserEmailAvailable,
      {
        email,
      },
    );
    const created = await createAccount(ctx, {
      provider: "password",
      account: { id: email, secret: args.password },
      profile: {
        email,
        firstName,
        lastName,
        name: `${firstName} ${lastName}`,
        emailVerificationTime: Date.now(),
      },
      shouldLinkViaEmail: true,
      shouldLinkViaPhone: false,
    });

    return { userId: created.user._id };
  },
});

function toIsoString(timestamp: number | undefined): string | null {
  return typeof timestamp === "number"
    ? new Date(timestamp).toISOString()
    : null;
}

function toArchiveReason(reason: string | undefined): string | undefined {
  const trimmed = reason?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function isActivatedUser(user: Doc<"users">) {
  return typeof user.emailVerificationTime === "number";
}

function toFilterSubject(user: Doc<"users">): AdminUserFilterSubject {
  return {
    name: formatUserDisplayName(user),
    email: user.email ?? null,
    phone: user.phone ?? null,
    joinedAt: new Date(user._creationTime).toISOString(),
    isSuperAdmin: user.isSuperAdmin === true,
    isArchived: user.archivedAt !== undefined,
  };
}

function matchesTextSearch(user: Doc<"users">, search: string | undefined) {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  return [
    formatUserDisplayName(user),
    user.email,
    user.phone,
    user.firstName,
    user.lastName,
  ].some((value) => searchTextIncludes(value, needle));
}

function matchesAdminUserFilterRule(
  subject: AdminUserFilterSubject,
  rule: BackendFilterRule,
) {
  switch (rule.field) {
    case "name":
      return matchesStringRule(subject.name, rule.operator, rule.value);
    case "email":
      return matchesStringRule(subject.email, rule.operator, rule.value);
    case "phone":
      return matchesStringRule(subject.phone, rule.operator, rule.value);
    case "joinedAt":
      return matchesStringRule(subject.joinedAt, rule.operator, rule.value);
    case "isSuperAdmin":
      return matchesBooleanRule(
        subject.isSuperAdmin,
        rule.operator,
        rule.value,
      );
    case "isArchived":
      return matchesBooleanRule(subject.isArchived, rule.operator, rule.value);
    default:
      return true;
  }
}

function matchesArchiveFilter(
  user: Doc<"users">,
  includeArchived: boolean | undefined,
  isArchived: boolean | undefined,
) {
  const archived = user.archivedAt !== undefined;
  if (isArchived !== undefined) {
    return archived === isArchived;
  }

  return includeArchived === true || !archived;
}

function resolveReferenceTimestamp(
  referenceTimestamp: number | undefined,
  ageGroup: AdminUserAgeGroup | undefined,
) {
  if (referenceTimestamp !== undefined) {
    return referenceTimestamp;
  }
  if (ageGroup !== undefined) {
    throw new Error(
      "referenceTimestamp is required when filtering admin users by age group.",
    );
  }

  return 0;
}

function resolveAdminUserAgeGroup(
  user: Doc<"users">,
  referenceTimestamp: number,
): AdminUserAgeGroup {
  return user._creationTime < referenceTimestamp - THIRTY_DAYS_MS
    ? "old"
    : "new";
}

function matchesAgeGroupFilter(
  user: Doc<"users">,
  ageGroup: AdminUserAgeGroup | undefined,
  referenceTimestamp: number,
) {
  if (ageGroup === undefined) {
    return true;
  }

  return resolveAdminUserAgeGroup(user, referenceTimestamp) === ageGroup;
}

function compareNullableStrings(
  left: string | null,
  right: string | null,
  sortOrder: SortOrder,
) {
  return compareStrings(left ?? "", right ?? "", sortOrder);
}

function sortKeyFor(sortBy: AdminUserSortBy, user: Doc<"users">) {
  switch (sortBy) {
    case "name":
      return formatUserDisplayName(user);
    case "email":
      return user.email ?? "";
    case "isArchived":
      return user.archivedAt !== undefined ? 1 : 0;
    case "lastSeenAt":
      return user.lastSeenAt ?? 0;
    case "joinedAt":
    default:
      return user._creationTime;
  }
}

function compareUsers(
  left: Doc<"users">,
  right: Doc<"users">,
  sortBy: AdminUserSortBy,
  sortOrder: SortOrder,
) {
  const leftKey = sortKeyFor(sortBy, left);
  const rightKey = sortKeyFor(sortBy, right);
  if (typeof leftKey === "number" && typeof rightKey === "number") {
    return sortOrder === "asc" ? leftKey - rightKey : rightKey - leftKey;
  }

  return compareNullableStrings(String(leftKey), String(rightKey), sortOrder);
}

async function listActiveMembershipsForUser(
  ctx: AdminUserReadCtx,
  userId: Id<"users">,
) {
  const memberships = await ctx.db
    .query("clinicMembers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  return memberships.filter(
    (member) => member.deletedAt === undefined && isActiveMember(member),
  );
}

async function listOwnedClinicsForUser(
  ctx: AdminUserReadCtx,
  userId: Id<"users">,
) {
  return await ctx.db
    .query("clinics")
    .withIndex("by_owner", (q) => q.eq("ownerId", userId))
    .collect();
}

function resolveCurrentClinic(
  user: Doc<"users">,
  clinics: AdminUserClinicListItemDto[],
): AdminUserClinicDto | null {
  const activeClinic = user.activeClinicId
    ? clinics.find((clinic) => clinic.id === user.activeClinicId)
    : undefined;
  const fallbackClinic = activeClinic ?? clinics[0];
  if (!fallbackClinic) {
    return null;
  }

  return {
    id: fallbackClinic.id,
    name: fallbackClinic.name,
    slug: fallbackClinic.slug,
    isActive: fallbackClinic.isActive,
  };
}

async function buildSubscriptionSummary(
  ctx: AdminUserReadCtx,
  clinicId: Id<"clinics">,
  referenceTimestamp: number,
): Promise<AdminUserSubscriptionDto> {
  const subscription = await getCurrentClinicSubscription(ctx, clinicId);
  const plan = (subscription?.plan ??
    DEFAULT_STARTER_TRIAL_PLAN) as SubscriptionPlanId;
  const status = (subscription?.status ?? "none") as SubscriptionStateId;
  const source = (subscription?.source ?? null) as SubscriptionSourceId | null;
  const trialEndsAt = subscription?.trialEndsAt;
  const gracePeriodEndsAt = subscription?.gracePeriodEndsAt;
  const isTrialExpired =
    typeof trialEndsAt === "number" && referenceTimestamp >= trialEndsAt;
  const isInGracePeriod =
    typeof gracePeriodEndsAt === "number" &&
    referenceTimestamp < gracePeriodEndsAt;

  return {
    clinicId,
    plan,
    status,
    source,
    trialEnd: toIsoString(trialEndsAt),
    periodEnd: toIsoString(subscription?.periodEndsAt),
    cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd ?? false,
    isTrialExpired,
    isInGracePeriod,
    hasAccess: hasSubscriptionAccess(
      subscription,
      isTrialExpired,
      isInGracePeriod,
    ),
  };
}

async function listClinicDetailsForUser(
  ctx: AdminUserReadCtx,
  user: Doc<"users">,
  memberships: Doc<"clinicMembers">[],
  referenceTimestamp: number,
): Promise<AdminUserClinicListItemDto[]> {
  const rows = await Promise.all(
    memberships.map(async (membership) => {
      const clinic = await ctx.db.get(membership.clinicId);
      if (!clinic) {
        return null;
      }
      const [subscription, role] = await Promise.all([
        buildSubscriptionSummary(ctx, clinic._id, referenceTimestamp),
        ctx.db.get(membership.roleId),
      ]);

      return {
        id: clinic._id,
        name: clinic.name,
        slug: clinic.slug,
        isActive: user.activeClinicId === clinic._id,
        isOwner: clinic.ownerId === user._id,
        role: role?.name ?? null,
        subscription,
      };
    }),
  );

  return rows.filter((row): row is NonNullable<typeof row> => row !== null);
}

async function toAdminUserDto(
  ctx: AdminUserReadCtx,
  user: Doc<"users">,
  referenceTimestamp: number,
): Promise<AdminUserDto> {
  const [memberships, ownedClinics] = await Promise.all([
    listActiveMembershipsForUser(ctx, user._id),
    listOwnedClinicsForUser(ctx, user._id),
  ]);
  const clinics = await listClinicDetailsForUser(
    ctx,
    user,
    memberships,
    referenceTimestamp,
  );
  const currentClinic = resolveCurrentClinic(user, clinics);
  const subscription = currentClinic
    ? (clinics.find((clinic) => clinic.id === currentClinic.id)?.subscription ??
      null)
    : null;

  return {
    id: user._id,
    name: formatUserDisplayName(user),
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    email: user.email ?? null,
    phone: user.phone ?? null,
    image: user.image ?? null,
    joinedAt: new Date(user._creationTime).toISOString(),
    lastSeenAt: toIsoString(user.lastSeenAt),
    emailVerified: user.emailVerificationTime !== undefined,
    phoneVerified: user.phoneVerificationTime !== undefined,
    isSuperAdmin: user.isSuperAdmin === true,
    isArchived: user.archivedAt !== undefined,
    archivedAt: toIsoString(user.archivedAt),
    archiveReason: user.archiveReason ?? null,
    joinedClinicsCount: memberships.length,
    ownedClinicsCount: ownedClinics.length,
    currentClinic,
    subscription,
    clinics,
  };
}

async function assertNotLastSuperAdmin(
  ctx: AdminUserReadCtx,
  targetUser: Doc<"users">,
) {
  if (targetUser.isSuperAdmin !== true || targetUser.archivedAt !== undefined) {
    return;
  }

  const users = await ctx.db.query("users").collect();
  const hasAnotherActiveSuperAdmin = users.some(
    (user) =>
      user._id !== targetUser._id &&
      user.isSuperAdmin === true &&
      user.archivedAt === undefined,
  );

  if (!hasAnotherActiveSuperAdmin) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

async function assertUserCanAccessClinic(
  ctx: AdminUserReadCtx,
  userId: Id<"users">,
  clinicId: Id<"clinics">,
) {
  const clinic = await ctx.db.get(clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  if (clinic.ownerId === userId) {
    return;
  }

  const membership = await ctx.db
    .query("clinicMembers")
    .withIndex("by_user_and_clinic", (q) =>
      q.eq("userId", userId).eq("clinicId", clinicId),
    )
    .unique();
  if (!membership || !isActiveMember(membership)) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }
}

async function getCurrentAuthSession(ctx: AuthedQueryCtx | AuthedMutationCtx) {
  const sessionId = await getAuthSessionId(ctx);
  if (!sessionId) {
    return null;
  }

  return await ctx.db.get(sessionId);
}

export const getCurrentImpersonation = authedQuery({
  args: {},
  returns: currentImpersonationValidator,
  handler: async (ctx) => {
    const session = await getCurrentAuthSession(ctx);
    if (!session?.impersonatedByUserId || !session.impersonatedActiveClinicId) {
      return null;
    }

    const adminUser = await ctx.db.get(session.impersonatedByUserId);

    return {
      adminUserId: session.impersonatedByUserId,
      adminName: formatUserDisplayName(adminUser),
      targetUserId: ctx.userId,
      clinicId: session.impersonatedActiveClinicId,
      startedAt: session.impersonationStartedAt ?? session._creationTime,
    };
  },
});

export const createImpersonationTicket = authedMutation({
  args: {
    targetUserId: v.id("users"),
    clinicId: v.id("clinics"),
  },
  returns: createImpersonationTicketValidator,
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);
    if (args.targetUserId === ctx.userId) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const targetUser = await ctx.db.get(args.targetUserId);
    if (!targetUser || !isActivatedUser(targetUser)) {
      throw new AppError(ERROR_CODES.USER_NOT_FOUND);
    }
    if (targetUser.archivedAt !== undefined) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }

    await assertUserCanAccessClinic(ctx, targetUser._id, args.clinicId);

    const now = Date.now();
    const ticket = generateImpersonationTicket();
    await ctx.db.insert("adminImpersonationTickets", {
      ticketHash: sha256(ticket),
      adminUserId: ctx.userId,
      targetUserId: targetUser._id,
      clinicId: args.clinicId,
      expiresAt: now + IMPERSONATION_TICKET_MAX_AGE_MS,
      createdAt: now,
    });

    return { ticket };
  },
});

export const setSuperAdminStatus = authedMutation({
  args: {
    userId: v.id("users"),
    isSuperAdmin: v.boolean(),
    referenceTimestamp: v.optional(v.number()),
  },
  returns: adminUserValidator,
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);

    const user = await ctx.db.get(args.userId);
    if (!user || !isActivatedUser(user)) {
      throw new AppError(ERROR_CODES.USER_NOT_FOUND);
    }

    if (user.isSuperAdmin === args.isSuperAdmin) {
      return await toAdminUserDto(ctx, user, args.referenceTimestamp ?? 0);
    }

    if (!args.isSuperAdmin) {
      await assertNotLastSuperAdmin(ctx, user);
    }

    await ctx.db.patch(user._id, {
      isSuperAdmin: args.isSuperAdmin ? true : undefined,
    });

    const updatedUser = await ctx.db.get(user._id);
    if (!updatedUser) {
      throw new AppError(ERROR_CODES.USER_NOT_FOUND);
    }

    return await toAdminUserDto(ctx, updatedUser, args.referenceTimestamp ?? 0);
  },
});

export const consumeImpersonationTicket = internalMutation({
  args: {
    ticket: v.string(),
  },
  returns: consumeImpersonationTicketValidator,
  handler: async (ctx, args) => {
    const now = Date.now();
    const ticketHash = sha256(args.ticket.trim());
    const ticket = await ctx.db
      .query("adminImpersonationTickets")
      .withIndex("by_ticket_hash", (q) => q.eq("ticketHash", ticketHash))
      .unique();

    if (!ticket || ticket.usedAt !== undefined || ticket.expiresAt < now) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }

    const [adminUser, targetUser] = await Promise.all([
      ctx.db.get(ticket.adminUserId),
      ctx.db.get(ticket.targetUserId),
    ]);
    if (
      !adminUser?.isSuperAdmin ||
      !targetUser ||
      targetUser.archivedAt !== undefined
    ) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    await assertUserCanAccessClinic(ctx, targetUser._id, ticket.clinicId);
    const sessionId = await ctx.db.insert("authSessions", {
      userId: targetUser._id,
      expirationTime: now + IMPERSONATION_SESSION_MAX_AGE_MS,
      impersonatedByUserId: adminUser._id,
      impersonatedActiveClinicId: ticket.clinicId,
      impersonationStartedAt: now,
    });
    await ctx.db.patch(ticket._id, { usedAt: now });

    return { userId: targetUser._id, sessionId };
  },
});

export const list = authedQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    includeArchived: v.optional(v.boolean()),
    isArchived: v.optional(v.boolean()),
    ageGroup: v.optional(adminUserAgeGroupValidator),
    referenceTimestamp: v.optional(v.number()),
    sortBy: v.optional(adminUserSortByValidator),
    sortOrder: v.optional(sortOrderValidator),
  },
  returns: v.object({
    data: v.array(adminUserValidator),
    meta: listMetaValidator,
  }),
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);

    const page = clampPage(args.page);
    const limit = clampLimit(args.limit, 10, 200);
    const sortBy: AdminUserSortBy = args.sortBy ?? "joinedAt";
    const sortOrder = args.sortOrder ?? "desc";
    const filterNode = parseFilterNode(args.filter);
    const referenceTimestamp = resolveReferenceTimestamp(
      args.referenceTimestamp,
      args.ageGroup,
    );

    const users = await ctx.db.query("users").collect();
    const filtered = users.filter(
      (user) =>
        isActivatedUser(user) &&
        matchesArchiveFilter(user, args.includeArchived, args.isArchived) &&
        matchesAgeGroupFilter(user, args.ageGroup, referenceTimestamp) &&
        matchesTextSearch(user, args.search) &&
        matchesFilterNode(
          toFilterSubject(user),
          filterNode,
          matchesAdminUserFilterRule,
        ),
    );

    filtered.sort((left, right) =>
      compareUsers(left, right, sortBy, sortOrder),
    );

    const start = (page - 1) * limit;
    const paginated = filtered.slice(start, start + limit);
    const data = await Promise.all(
      paginated.map((user) => toAdminUserDto(ctx, user, referenceTimestamp)),
    );

    return {
      data,
      meta: buildMeta(filtered.length, page, limit),
    };
  },
});

export const get = authedQuery({
  args: {
    userId: v.id("users"),
    referenceTimestamp: v.optional(v.number()),
  },
  returns: adminUserValidator,
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);

    const user = await ctx.db.get(args.userId);
    if (!user || !isActivatedUser(user)) {
      throw new AppError(ERROR_CODES.USER_NOT_FOUND);
    }

    return await toAdminUserDto(ctx, user, args.referenceTimestamp ?? 0);
  },
});

export const listClinicsForUser = authedQuery({
  args: {
    userId: v.id("users"),
    referenceTimestamp: v.optional(v.number()),
  },
  returns: v.array(adminUserClinicListItemValidator),
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);

    const user = await ctx.db.get(args.userId);
    if (!user || !isActivatedUser(user)) {
      throw new AppError(ERROR_CODES.USER_NOT_FOUND);
    }

    const memberships = await listActiveMembershipsForUser(ctx, user._id);
    const referenceTimestamp = args.referenceTimestamp ?? 0;

    return await listClinicDetailsForUser(
      ctx,
      user,
      memberships,
      referenceTimestamp,
    );
  },
});

export const archive = authedMutation({
  args: {
    userId: v.id("users"),
    reason: v.optional(v.string()),
  },
  returns: adminUserValidator,
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);

    if (args.userId === ctx.userId) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const user = await ctx.db.get(args.userId);
    if (!user || !isActivatedUser(user)) {
      throw new AppError(ERROR_CODES.USER_NOT_FOUND);
    }

    await assertNotLastSuperAdmin(ctx, user);

    const archivedAt = user.archivedAt ?? Date.now();
    const archiveReason = toArchiveReason(args.reason);
    await ctx.db.patch(user._id, {
      activeClinicId: undefined,
      archivedAt,
      archivedByUserId: ctx.userId,
      archiveReason,
    });
    await invalidateSessions(
      ctx as unknown as GenericActionCtx<GenericDataModel>,
      {
        userId: user._id,
      },
    );

    return await toAdminUserDto(
      ctx,
      {
        ...user,
        activeClinicId: undefined,
        archivedAt,
        archivedByUserId: ctx.userId,
        archiveReason,
      },
      archivedAt,
    );
  },
});
