export declare const list: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"prescriptions">;
    _creationTime: number;
    deletedAt?: number | undefined;
    title?: string | undefined;
    notes?: string | undefined;
    cancelledAt?: number | undefined;
    issuedAt?: number | undefined;
    clinicalDiagnosis?: string | undefined;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    status: "draft" | "cancelled" | "issued";
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
}[]>>;
export declare const listDetailed: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"prescriptions">;
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
    organizationId: import("convex/values").GenericId<"clinics">;
    clinicalDiagnosis: string | null;
    status: string;
    notes: string | null;
    dentistName: string | null;
    medications: {
        id: import("convex/values").GenericId<"prescriptionMedications">;
        medicineId: string;
        drugName: string;
        dosage: string | null;
        route: string | null;
        frequency: string | null;
        duration: string | null;
        specialInstructions: string | null;
        sortOrder: number;
        createdAt: string;
        updatedAt: string;
    }[];
    medicationCount: number;
    createdAt: string;
    updatedAt: string;
}[]>>;
export declare const listDetailedForPatient: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    status?: "active" | "cancelled" | undefined;
    search?: string | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"prescriptions">;
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
    organizationId: import("convex/values").GenericId<"clinics">;
    clinicalDiagnosis: string | null;
    status: string;
    notes: string | null;
    dentistName: string | null;
    medications: {
        id: import("convex/values").GenericId<"prescriptionMedications">;
        medicineId: string;
        drugName: string;
        dosage: string | null;
        route: string | null;
        frequency: string | null;
        duration: string | null;
        specialInstructions: string | null;
        sortOrder: number;
        createdAt: string;
        updatedAt: string;
    }[];
    medicationCount: number;
    createdAt: string;
    updatedAt: string;
}[]>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    prescriptionId: import("convex/values").GenericId<"prescriptions">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"prescriptions">;
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
    organizationId: import("convex/values").GenericId<"clinics">;
    clinicalDiagnosis: string | null;
    status: string;
    notes: string | null;
    dentistName: string | null;
    medications: {
        id: import("convex/values").GenericId<"prescriptionMedications">;
        medicineId: string;
        drugName: string;
        dosage: string | null;
        route: string | null;
        frequency: string | null;
        duration: string | null;
        specialInstructions: string | null;
        sortOrder: number;
        createdAt: string;
        updatedAt: string;
    }[];
    medicationCount: number;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    notes?: string | undefined;
    dentistId?: import("convex/values").GenericId<"dentists"> | undefined;
    clinicalDiagnosis?: string | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    medications: {
        name?: string | undefined;
        sortOrder?: number | undefined;
        drugName?: string | undefined;
        dosage?: string | undefined;
        route?: string | undefined;
        frequency?: string | undefined;
        duration?: string | undefined;
        specialInstructions?: string | undefined;
    }[];
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    prescriptionId: import("convex/values").GenericId<"prescriptions">;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    notes?: string | null | undefined;
    clinicalDiagnosis?: string | null | undefined;
    medications?: {
        name?: string | undefined;
        sortOrder?: number | undefined;
        drugName?: string | undefined;
        dosage?: string | null | undefined;
        route?: string | null | undefined;
        frequency?: string | null | undefined;
        duration?: string | null | undefined;
        specialInstructions?: string | null | undefined;
    }[] | undefined;
    prescriptionId: import("convex/values").GenericId<"prescriptions">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    prescriptionId: import("convex/values").GenericId<"prescriptions">;
}>>;
export declare const issue: import("convex/server").RegisteredMutation<"public", {
    prescriptionId: import("convex/values").GenericId<"prescriptions">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    prescriptionId: import("convex/values").GenericId<"prescriptions">;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    prescriptionId: import("convex/values").GenericId<"prescriptions">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    prescriptionId: import("convex/values").GenericId<"prescriptions">;
}>>;
