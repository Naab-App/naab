export declare const list: import("convex/server").RegisteredQuery<"public", {
    specialization?: string | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "name" | "phone" | "createdAt" | "commissionRate" | undefined;
    hasCommission?: string | undefined;
    mustInclude?: import("convex/values").GenericId<"dentists"> | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: {
        id: import("convex/values").GenericId<"dentists">;
        memberId: import("convex/values").GenericId<"clinicMembers">;
        userId: import("convex/values").GenericId<"users">;
        licenseNumber: string | null;
        specialization: string | null;
        phone: null;
        bio: null;
        commissionRate: number;
        color: string;
        isArchived: boolean;
        organizationId: import("convex/values").GenericId<"clinics">;
        user: {
            id: import("convex/values").GenericId<"users">;
            name: string;
            email: string;
            image: string | null;
        };
        createdAt: string;
        updatedAt: string;
    }[];
    meta: import("./lib/listing").ListMeta;
}>>;
export declare const summary: import("convex/server").RegisteredQuery<"public", {
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    mustInclude?: import("convex/values").GenericId<"dentists"> | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: {
        id: import("convex/values").GenericId<"dentists">;
        memberId: import("convex/values").GenericId<"clinicMembers">;
        userId: import("convex/values").GenericId<"users">;
        specialization: string | null;
        color: string;
        isArchived: boolean;
        user: {
            id: import("convex/values").GenericId<"users">;
            name: string;
            image: string | null;
        };
    }[];
    meta: import("./lib/listing").ListMeta;
}>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    dentistId: import("convex/values").GenericId<"dentists">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"dentists">;
    memberId: import("convex/values").GenericId<"clinicMembers">;
    userId: import("convex/values").GenericId<"users">;
    licenseNumber: string | null;
    specialization: string | null;
    phone: null;
    bio: null;
    commissionRate: number;
    color: string;
    isArchived: boolean;
    organizationId: import("convex/values").GenericId<"clinics">;
    user: {
        id: import("convex/values").GenericId<"users">;
        name: string;
        email: string;
        image: string | null;
    };
    createdAt: string;
    updatedAt: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    phone?: string | null | undefined;
    licenseNumber?: string | null | undefined;
    specialization?: string | null | undefined;
    bio?: string | null | undefined;
    memberId: import("convex/values").GenericId<"clinicMembers">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"dentists">;
    memberId: import("convex/values").GenericId<"clinicMembers">;
    userId: import("convex/values").GenericId<"users">;
    licenseNumber: string | null;
    specialization: string | null;
    phone: null;
    bio: null;
    commissionRate: number;
    color: string;
    isArchived: boolean;
    organizationId: import("convex/values").GenericId<"clinics">;
    user: {
        id: import("convex/values").GenericId<"users">;
        name: string;
        email: string;
        image: string | null;
    };
    createdAt: string;
    updatedAt: string;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    phone?: string | null | undefined;
    licenseNumber?: string | null | undefined;
    specialization?: string | null | undefined;
    color?: string | undefined;
    commissionRate?: number | undefined;
    bio?: string | null | undefined;
    dentistId: import("convex/values").GenericId<"dentists">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"dentists">;
    memberId: import("convex/values").GenericId<"clinicMembers">;
    userId: import("convex/values").GenericId<"users">;
    licenseNumber: string | null;
    specialization: string | null;
    phone: null;
    bio: null;
    commissionRate: number;
    color: string;
    isArchived: boolean;
    organizationId: import("convex/values").GenericId<"clinics">;
    user: {
        id: import("convex/values").GenericId<"users">;
        name: string;
        email: string;
        image: string | null;
    };
    createdAt: string;
    updatedAt: string;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    dentistId: import("convex/values").GenericId<"dentists">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    dentistId: import("convex/values").GenericId<"dentists">;
}>>;
export declare const restore: import("convex/server").RegisteredMutation<"public", {
    dentistId: import("convex/values").GenericId<"dentists">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"dentists">;
    memberId: import("convex/values").GenericId<"clinicMembers">;
    userId: import("convex/values").GenericId<"users">;
    licenseNumber: string | null;
    specialization: string | null;
    phone: null;
    bio: null;
    commissionRate: number;
    color: string;
    isArchived: boolean;
    organizationId: import("convex/values").GenericId<"clinics">;
    user: {
        id: import("convex/values").GenericId<"users">;
        name: string;
        email: string;
        image: string | null;
    };
    createdAt: string;
    updatedAt: string;
}>>;
export declare const eligibleMembers: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    memberId: import("convex/values").GenericId<"clinicMembers">;
    userId: import("convex/values").GenericId<"users">;
    role: string;
    user: {
        id: import("convex/values").GenericId<"users">;
        name: string;
        email: string;
        image: string | null;
    };
}[]>>;
export declare const promoteMember: import("convex/server").RegisteredMutation<"public", {
    memberId: import("convex/values").GenericId<"clinicMembers">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"dentists">;
    memberId: import("convex/values").GenericId<"clinicMembers">;
    userId: import("convex/values").GenericId<"users">;
    licenseNumber: string | null;
    specialization: string | null;
    phone: null;
    bio: null;
    commissionRate: number;
    color: string;
    isArchived: boolean;
    organizationId: import("convex/values").GenericId<"clinics">;
    user: {
        id: import("convex/values").GenericId<"users">;
        name: string;
        email: string;
        image: string | null;
    };
    createdAt: string;
    updatedAt: string;
}>>;
export declare const getSchedule: import("convex/server").RegisteredQuery<"public", {
    startDate?: string | null | undefined;
    endDate?: string | null | undefined;
    dentistId: import("convex/values").GenericId<"dentists">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    dentistId: import("convex/values").GenericId<"dentists">;
    slots: {
        visitId: import("convex/values").GenericId<"visits">;
        patientId: import("convex/values").GenericId<"patients">;
        patientName: string;
        scheduledAt: string | null;
        endTime: null;
        status: "cancelled" | "scheduled" | "completed" | "no_show";
        title: string | null;
    }[];
}>>;
