import type { Id } from './_generated/dataModel';
import { type SubscriptionPlanId, type SubscriptionSourceId, type SubscriptionStateId } from './lib/subscriptions';
interface AdminUserClinicDto {
    id: Id<'clinics'>;
    name: string;
    slug: string;
    isActive: boolean;
}
interface AdminUserSubscriptionDto {
    clinicId: Id<'clinics'>;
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
    id: Id<'clinics'>;
    name: string;
    slug: string;
    isActive: boolean;
    isOwner: boolean;
    role: string | null;
    subscription: AdminUserSubscriptionDto | null;
}
interface AdminUserDto {
    id: Id<'users'>;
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
export declare const internalAssertSuperAdmin: import("convex/server").RegisteredQuery<"internal", {
    userId: import("convex/values").GenericId<"users">;
}, Promise<null>>;
export declare const internalAssertNewUserEmailAvailable: import("convex/server").RegisteredQuery<"internal", {
    email: string;
}, Promise<null>>;
export declare const createVerifiedPasswordUser: import("convex/server").RegisteredAction<"public", {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
}, Promise<{
    userId: string & {
        __tableName: "users";
    };
}>>;
export declare const getCurrentImpersonation: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    adminUserId: import("convex/values").GenericId<"users">;
    adminName: string;
    targetUserId: Id<"users">;
    clinicId: import("convex/values").GenericId<"clinics">;
    startedAt: number;
} | null>>;
export declare const createImpersonationTicket: import("convex/server").RegisteredMutation<"public", {
    targetUserId: import("convex/values").GenericId<"users">;
    clinicId: import("convex/values").GenericId<"clinics">;
}, Promise<{
    ticket: string;
}>>;
export declare const consumeImpersonationTicket: import("convex/server").RegisteredMutation<"internal", {
    ticket: string;
}, Promise<{
    userId: import("convex/values").GenericId<"users">;
    sessionId: import("convex/values").GenericId<"authSessions">;
}>>;
export declare const list: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "name" | "email" | "lastSeenAt" | "joinedAt" | "isArchived" | undefined;
    referenceTimestamp?: number | undefined;
    isArchived?: boolean | undefined;
    includeArchived?: boolean | undefined;
    ageGroup?: "new" | "old" | undefined;
}, Promise<{
    data: AdminUserDto[];
    meta: import("./lib/listing").ListMeta;
}>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    referenceTimestamp?: number | undefined;
    userId: import("convex/values").GenericId<"users">;
}, Promise<AdminUserDto>>;
export declare const listClinicsForUser: import("convex/server").RegisteredQuery<"public", {
    referenceTimestamp?: number | undefined;
    userId: import("convex/values").GenericId<"users">;
}, Promise<AdminUserClinicListItemDto[]>>;
export declare const archive: import("convex/server").RegisteredMutation<"public", {
    reason?: string | undefined;
    userId: import("convex/values").GenericId<"users">;
}, Promise<AdminUserDto>>;
export {};
