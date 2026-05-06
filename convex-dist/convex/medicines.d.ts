export type MedicineSortBy = 'createdAt' | 'dosage' | 'duration' | 'frequency' | 'name' | 'route' | 'updatedAt';
export type MedicineTab = 'recently';
export declare const list: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    sortBy?: "name" | "createdAt" | "updatedAt" | "dosage" | "route" | "frequency" | "duration" | undefined;
    tab?: "recently" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: {
        id: import("convex/values").GenericId<"prescriptionTemplates">;
        clinicId: import("convex/values").GenericId<"clinics">;
        name: string;
        dosage: string | null;
        route: string | null;
        frequency: string | null;
        duration: string | null;
        specialInstructions: string | null;
        medicationCount: number;
        createdAt: string;
        updatedAt: string;
    }[];
}>>;
export declare const listSuggestions: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: {
        drugName: string;
        dosage: string | null;
        route: string | null;
        frequency: string | null;
        duration: string | null;
        specialInstructions: string | null;
    }[];
}>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    medicineId: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId: import("convex/values").GenericId<"clinics">;
    name: string;
    dosage: string | null;
    route: string | null;
    frequency: string | null;
    duration: string | null;
    specialInstructions: string | null;
    medicationCount: number;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    dosage?: string | null | undefined;
    route?: string | null | undefined;
    frequency?: string | null | undefined;
    duration?: string | null | undefined;
    specialInstructions?: string | null | undefined;
    drugName: string;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId: import("convex/values").GenericId<"clinics">;
    name: string;
    dosage: string | null;
    route: string | null;
    frequency: string | null;
    duration: string | null;
    specialInstructions: string | null;
    medicationCount: number;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    drugName?: string | undefined;
    dosage?: string | null | undefined;
    route?: string | null | undefined;
    frequency?: string | null | undefined;
    duration?: string | null | undefined;
    specialInstructions?: string | null | undefined;
    medicineId: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId: import("convex/values").GenericId<"clinics">;
    name: string;
    dosage: string | null;
    route: string | null;
    frequency: string | null;
    duration: string | null;
    specialInstructions: string | null;
    medicationCount: number;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    medicineId: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    medicineId: import("convex/values").GenericId<"prescriptionTemplates">;
}>>;
