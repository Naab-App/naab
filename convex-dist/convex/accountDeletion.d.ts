import type { Id } from './_generated/dataModel';
export declare const getOwnedClinics: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    clinics: {
        id: import("convex/values").GenericId<"clinics">;
        name: string;
        slug: string;
    }[];
    isOwner: boolean;
}>>;
export declare const getEligibleOwners: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    owners: {
        id: Id<"clinicMembers">;
        userId: Id<"users">;
        name: string;
        email: string;
        image: string | null;
        organizationId: Id<"clinics">;
        organizationName: string;
        role: string;
    }[];
}>>;
export declare const initiate: import("convex/server").RegisteredMutation<"public", {
    newOwnerId?: import("convex/values").GenericId<"users"> | undefined;
    confirmEmail: string;
}, Promise<{
    success: true;
    message: string;
    clinicsDeleted: boolean;
    ownershipTransferred: boolean;
}>>;
