export declare const listMine: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    memberId: import("convex/values").GenericId<"clinicMembers">;
    clinic: {
        id: import("convex/values").GenericId<"clinics">;
        name: string;
        slug: string;
        logo: string | null;
    };
    role: string | null;
    invitedAt: number;
    invitedBy: {
        id: import("convex/values").GenericId<"users">;
        name: string | null;
        email: string | null;
    } | null;
}[]>>;
export declare const accept: import("convex/server").RegisteredMutation<"public", {
    clinicId: import("convex/values").GenericId<"clinics">;
}, Promise<{
    memberId: import("./_generated/dataModel").Id<"clinicMembers">;
    clinicId: import("./_generated/dataModel").Id<"clinics">;
}>>;
export declare const reject: import("convex/server").RegisteredMutation<"public", {
    clinicId: import("convex/values").GenericId<"clinics">;
}, Promise<{
    memberId: import("./_generated/dataModel").Id<"clinicMembers">;
}>>;
