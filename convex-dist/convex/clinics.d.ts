export declare const create: import("convex/server").RegisteredMutation<"public", {
    logo?: string | undefined;
    name: string;
    slug: string;
}, Promise<{
    clinicId: import("convex/values").GenericId<"clinics">;
}>>;
export declare const listForSelection: import("convex/server").RegisteredQuery<"public", {
    currentTimestamp: number;
}, Promise<{
    id: import("convex/values").GenericId<"clinics">;
    memberId: import("convex/values").GenericId<"clinicMembers">;
    name: string;
    slug: string;
    logo: string | null;
    role: string | null;
    status: import("./model/authz/membership").MemberStatus;
    isActive: boolean;
    hasAccess: boolean;
    isTrialExpired: boolean;
}[]>>;
export declare const getActive: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    id: import("convex/values").GenericId<"clinics">;
    name: string;
    slug: string;
    logo: string | null;
    role: string | null;
    branchesCount: number;
} | null>>;
export declare const setActive: import("convex/server").RegisteredMutation<"public", {
    clinicId: import("convex/values").GenericId<"clinics">;
}, Promise<{
    clinicId: import("convex/values").GenericId<"clinics">;
}>>;
export declare const clearActive: import("convex/server").RegisteredMutation<"public", {}, Promise<{
    clinicId: null;
}>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"clinics">;
    _creationTime: number;
    logo?: string | undefined;
    logoStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
    nextInvoiceNumber?: number | undefined;
    name: string;
    createdAt: number;
    updatedAt: number;
    slug: string;
    currency: string;
    ownerId: import("convex/values").GenericId<"users">;
}>>;
export declare const leave: import("convex/server").RegisteredMutation<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    clinicId: import("convex/values").GenericId<"clinics">;
    memberId: import("convex/values").GenericId<"clinicMembers">;
    success: boolean;
}>>;
export declare const checkSlug: import("convex/server").RegisteredQuery<"public", {
    slug: string;
}, Promise<{
    available: boolean;
    slug: string;
}>>;
export declare const transferOwnership: import("convex/server").RegisteredMutation<"public", {
    newOwnerId: import("convex/values").GenericId<"users">;
    password: string;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    success: true;
    message: string;
}>>;
