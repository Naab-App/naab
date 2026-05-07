import type { Id } from "./_generated/dataModel";
import { type PatientGender } from "./lib/clinical";
interface PatientFamilyDto {
    id: Id<"families">;
    name: string | null;
}
interface PatientAllergyDto {
    id: Id<"patientAllergies">;
    allergyId: Id<"allergies">;
    name: string;
    description: string | null;
    dangerLevel: "danger" | "normal";
}
interface PatientDto {
    id: Id<"patients">;
    customId: string | null;
    fullName: string;
    phone: string | null;
    email: string | null;
    dateOfBirth: string | null;
    age: number | null;
    gender: PatientGender | null;
    isChild: boolean;
    address: string | null;
    city: string | null;
    state: string | null;
    postalCode: string | null;
    country: string | null;
    photoUrl: string | null;
    notes: string | null;
    familyId: Id<"families"> | null;
    family: PatientFamilyDto | null;
    primaryDentistId: Id<"dentists"> | null;
    userId: Id<"users"> | null;
    createdByUserId: Id<"users"> | null;
    organizationId: Id<"clinics">;
    linkCode: string;
    linkToken: string;
    isActive: boolean;
    balance: number;
    totalInvoiced: number;
    totalPaid: number;
    totalUnpaid: number;
    availableBalance: number;
    visitCount: number;
    lastVisitAt: string | null;
    allergies: PatientAllergyDto[];
    hasDangerAllergy: boolean;
    createdAt: string;
    updatedAt: string;
}
export declare const list: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    familyId?: import("convex/values").GenericId<"families"> | undefined;
    gender?: "male" | "female" | "other" | undefined;
    primaryDentistId?: import("convex/values").GenericId<"dentists"> | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    isActive?: boolean | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "phone" | "createdAt" | "fullName" | "gender" | "totalInvoiced" | "totalPaid" | "totalUnpaid" | "lastVisitAt" | "isActive" | "familyName" | "availableBalance" | undefined;
    currentTimestamp?: number | undefined;
    includeInactive?: boolean | undefined;
    activityFilter?: "recently_visited" | "idle" | "no_visits" | undefined;
    referenceTimestamp?: number | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: PatientDto[];
    meta: import("./lib/listing").ListMeta;
}>>;
export declare const getSummary: import("convex/server").RegisteredQuery<"public", {
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: {
        id: import("convex/values").GenericId<"patients">;
        customId: string | null;
        fullName: string;
        photoUrl: string | null;
    }[];
    meta: import("./lib/listing").ListMeta;
}>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    currentTimestamp?: number | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<PatientDto>>;
export declare const getDentists: import("convex/server").RegisteredQuery<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"dentists">;
    userId: string | import("convex/values").GenericId<"users">;
    specialization: string | null;
    color: string;
    isArchived: boolean;
    user: {
        id: import("convex/values").GenericId<"users">;
        name: string;
        image: string | null;
    } | null;
}[]>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    email?: string | undefined;
    phone?: string | undefined;
    address?: string | undefined;
    city?: string | undefined;
    state?: string | undefined;
    postalCode?: string | undefined;
    country?: string | undefined;
    familyId?: import("convex/values").GenericId<"families"> | undefined;
    customId?: string | undefined;
    dateOfBirth?: string | undefined;
    gender?: "male" | "female" | "other" | undefined;
    isChild?: boolean | undefined;
    photoUrl?: string | undefined;
    notes?: string | undefined;
    primaryDentistId?: import("convex/values").GenericId<"dentists"> | undefined;
    fullName: string;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<PatientDto>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    email?: string | null | undefined;
    phone?: string | null | undefined;
    address?: string | null | undefined;
    city?: string | null | undefined;
    state?: string | null | undefined;
    postalCode?: string | null | undefined;
    country?: string | null | undefined;
    familyId?: import("convex/values").GenericId<"families"> | null | undefined;
    customId?: string | null | undefined;
    fullName?: string | undefined;
    dateOfBirth?: string | null | undefined;
    gender?: "male" | "female" | "other" | null | undefined;
    isChild?: boolean | undefined;
    photoUrl?: string | null | undefined;
    notes?: string | null | undefined;
    primaryDentistId?: import("convex/values").GenericId<"dentists"> | null | undefined;
    isActive?: boolean | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<PatientDto>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    patientId: import("convex/values").GenericId<"patients">;
}>>;
export declare const restore: import("convex/server").RegisteredMutation<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<PatientDto>>;
export declare const refundBalance: import("convex/server").RegisteredMutation<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    amount: number;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<PatientDto>>;
export declare const regenerateLink: import("convex/server").RegisteredMutation<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    linkCode: string;
    linkToken: string;
}>>;
export {};
