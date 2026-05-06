import type { Doc, Id } from './_generated/dataModel';
declare function buildTemplateDto(template: Doc<'prescriptionTemplates'>, medications: Doc<'prescriptionTemplateMedications'>[]): {
    id: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId: import("convex/values").GenericId<"clinics">;
    name: string;
    medications: {
        id: Id<"prescriptionTemplateMedications">;
        templateId: Id<"prescriptionTemplates">;
        drugName: string;
        dosage: string | null;
        route: string | null;
        frequency: string | null;
        duration: string | null;
        specialInstructions: string | null;
        sortOrder: number;
        createdAt: number;
        updatedAt: number;
    }[];
    medicationCount: number;
    createdAt: number;
    updatedAt: number;
};
export type PrescriptionTemplateDto = ReturnType<typeof buildTemplateDto>;
export declare const list: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "name" | "createdAt" | "updatedAt" | "dosage" | "route" | "frequency" | "duration" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: {
        id: import("convex/values").GenericId<"prescriptionTemplates">;
        clinicId: import("convex/values").GenericId<"clinics">;
        name: string;
        medications: {
            id: Id<"prescriptionTemplateMedications">;
            templateId: Id<"prescriptionTemplates">;
            drugName: string;
            dosage: string | null;
            route: string | null;
            frequency: string | null;
            duration: string | null;
            specialInstructions: string | null;
            sortOrder: number;
            createdAt: number;
            updatedAt: number;
        }[];
        medicationCount: number;
        createdAt: number;
        updatedAt: number;
    }[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
}>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    templateId: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId: import("convex/values").GenericId<"clinics">;
    name: string;
    medications: {
        id: Id<"prescriptionTemplateMedications">;
        templateId: Id<"prescriptionTemplates">;
        drugName: string;
        dosage: string | null;
        route: string | null;
        frequency: string | null;
        duration: string | null;
        specialInstructions: string | null;
        sortOrder: number;
        createdAt: number;
        updatedAt: number;
    }[];
    medicationCount: number;
    createdAt: number;
    updatedAt: number;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    name: string;
    medications: {
        sortOrder?: number | undefined;
        dosage?: string | null | undefined;
        route?: string | null | undefined;
        frequency?: string | null | undefined;
        duration?: string | null | undefined;
        specialInstructions?: string | null | undefined;
        drugName: string;
    }[];
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId: import("convex/values").GenericId<"clinics">;
    name: string;
    medications: {
        id: Id<"prescriptionTemplateMedications">;
        templateId: Id<"prescriptionTemplates">;
        drugName: string;
        dosage: string | null;
        route: string | null;
        frequency: string | null;
        duration: string | null;
        specialInstructions: string | null;
        sortOrder: number;
        createdAt: number;
        updatedAt: number;
    }[];
    medicationCount: number;
    createdAt: number;
    updatedAt: number;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    medications?: {
        sortOrder?: number | undefined;
        dosage?: string | null | undefined;
        route?: string | null | undefined;
        frequency?: string | null | undefined;
        duration?: string | null | undefined;
        specialInstructions?: string | null | undefined;
        drugName: string;
    }[] | undefined;
    templateId: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId: import("convex/values").GenericId<"clinics">;
    name: string;
    medications: {
        id: Id<"prescriptionTemplateMedications">;
        templateId: Id<"prescriptionTemplates">;
        drugName: string;
        dosage: string | null;
        route: string | null;
        frequency: string | null;
        duration: string | null;
        specialInstructions: string | null;
        sortOrder: number;
        createdAt: number;
        updatedAt: number;
    }[];
    medicationCount: number;
    createdAt: number;
    updatedAt: number;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    templateId: import("convex/values").GenericId<"prescriptionTemplates">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    success: true;
}>>;
export {};
