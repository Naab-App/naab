export declare const list: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    role?: "admin" | "owner" | "dentist" | "receptionist" | "member" | undefined;
    sortBy?: "name" | "email" | "createdAt" | "commissionRate" | "role" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    memberId: import("convex/values").GenericId<"clinicMembers">;
    userId: import("convex/values").GenericId<"users">;
    user: {
        _id: import("convex/values").GenericId<"users">;
        _creationTime: number;
        name?: string | undefined;
        image?: string | undefined;
        imageStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
        email?: string | undefined;
        emailVerificationTime?: number | undefined;
        phone?: string | undefined;
        phoneVerificationTime?: number | undefined;
        isAnonymous?: boolean | undefined;
        isSuperAdmin?: boolean | undefined;
        firstName?: string | undefined;
        lastName?: string | undefined;
        activeClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
        lastSeenAt?: number | undefined;
        archivedAt?: number | undefined;
        archivedByUserId?: import("convex/values").GenericId<"users"> | undefined;
        archiveReason?: string | undefined;
    } | null;
    roleId: import("convex/values").GenericId<"roles">;
    role: string | null;
    status: import("./model/authz/membership").MemberStatus;
    invitedBy: import("convex/values").GenericId<"users"> | null;
    invitedAt: number | null;
    acceptedAt: number | null;
    joinedAt: number;
    dentistId: import("convex/values").GenericId<"dentists"> | null;
    commissionRate: number | null;
    overrides: {
        id: import("convex/values").GenericId<"memberPermissionOverrides">;
        permission: string;
        effect: "grant" | "revoke";
    }[];
}[]>>;
export declare const updateRole: import("convex/server").RegisteredMutation<"public", {
    roleId: import("convex/values").GenericId<"roles">;
    memberId: import("convex/values").GenericId<"clinicMembers">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    memberId: import("convex/values").GenericId<"clinicMembers">;
    roleId: import("convex/values").GenericId<"roles">;
    role: string;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    memberId: import("convex/values").GenericId<"clinicMembers">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    memberId: import("convex/values").GenericId<"clinicMembers">;
}>>;
export declare const getContext: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    role: string;
    permissions: string[];
    isOwner: boolean;
    dentistId: import("./_generated/dataModel").Id<"dentists"> | null;
    commissionRate: number | null;
}>>;
export declare const invite: import("convex/server").RegisteredMutation<"public", {
    email: string;
    roleId: import("convex/values").GenericId<"roles">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<import("./model/invitations").CreateMemberInvitationResult>>;
export declare const cancelInvite: import("convex/server").RegisteredMutation<"public", {
    memberId: import("convex/values").GenericId<"clinicMembers">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    memberId: import("./_generated/dataModel").Id<"clinicMembers">;
}>>;
