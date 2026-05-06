export declare const list: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"treatmentPlans">;
    _creationTime: number;
    deletedAt?: number | undefined;
    title?: string | undefined;
    notes?: string | undefined;
    cancelledAt?: number | undefined;
    cancellationReason?: string | undefined;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    status: "draft" | "active" | "cancelled";
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
}[]>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"treatmentPlans">;
    _creationTime: number;
    deletedAt?: number | undefined;
    title?: string | undefined;
    notes?: string | undefined;
    cancelledAt?: number | undefined;
    cancellationReason?: string | undefined;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    status: "draft" | "active" | "cancelled";
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
}>>;
export declare const listDetailed: import("convex/server").RegisteredQuery<"public", {
    patientId?: import("convex/values").GenericId<"patients"> | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "createdAt" | "title" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: {
        id: import("convex/values").GenericId<"treatmentPlans">;
        patientId: import("convex/values").GenericId<"patients">;
        organizationId: import("convex/values").GenericId<"clinics">;
        title: string;
        invoice: {
            id: import("convex/values").GenericId<"invoices">;
            invoiceNumber: string;
            totalAmount: string;
            paidAmount: string;
            balance: string;
            status: "pending" | "partial" | "paid";
            createdAt: string;
            updatedAt: string;
        } | null;
        visits: {
            id: import("convex/values").GenericId<"visits">;
            dentistId: import("convex/values").GenericId<"dentists">;
            branchId: string;
            branchName: string | null;
            title: string | null;
            status: "draft" | "cancelled" | "scheduled" | "completed" | "no_show";
            scheduledAt: string | undefined;
            startTime: string | null;
            endTime: string | null;
            totalPrice: string;
            dentistName: string | null;
            isDentistArchived: boolean;
            commissionRate: number | null;
            notes: string | null;
            createdAt: string;
            updatedAt: string;
        }[];
        createdAt: string;
        updatedAt: string;
    }[];
    meta: import("./lib/listing").ListMeta;
}>>;
export declare const getDetailed: import("convex/server").RegisteredQuery<"public", {
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"treatmentPlans">;
    patientId: import("convex/values").GenericId<"patients">;
    organizationId: import("convex/values").GenericId<"clinics">;
    title: string;
    invoice: {
        id: import("convex/values").GenericId<"invoices">;
        invoiceNumber: string;
        totalAmount: string;
        paidAmount: string;
        balance: string;
        status: "pending" | "partial" | "paid";
        createdAt: string;
        updatedAt: string;
    } | null;
    visits: {
        id: import("convex/values").GenericId<"visits">;
        dentistId: import("convex/values").GenericId<"dentists">;
        branchId: string;
        branchName: string | null;
        title: string | null;
        status: "draft" | "cancelled" | "scheduled" | "completed" | "no_show";
        scheduledAt: string | undefined;
        startTime: string | null;
        endTime: string | null;
        totalPrice: string;
        dentistName: string | null;
        isDentistArchived: boolean;
        commissionRate: number | null;
        notes: string | null;
        createdAt: string;
        updatedAt: string;
    }[];
    createdAt: string;
    updatedAt: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    title?: string | undefined;
    notes?: string | undefined;
    dentistId?: import("convex/values").GenericId<"dentists"> | undefined;
    baseVisitId?: import("convex/values").GenericId<"visits"> | null | undefined;
    additionalVisit?: {
        status?: "draft" | "scheduled" | undefined;
        title?: string | null | undefined;
        notes?: string | null | undefined;
        dentition?: "adult" | "child" | undefined;
        scheduledAt?: number | null | undefined;
        endTime?: number | null | undefined;
        branchId: string;
    } | null | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans">;
    createdVisitId: import("convex/values").GenericId<"visits"> | null;
    id: import("convex/values").GenericId<"treatmentPlans">;
    patientId: import("convex/values").GenericId<"patients">;
    organizationId: import("convex/values").GenericId<"clinics">;
    title: string;
    invoice: {
        id: import("convex/values").GenericId<"invoices">;
        invoiceNumber: string;
        totalAmount: string;
        paidAmount: string;
        balance: string;
        status: "pending" | "partial" | "paid";
        createdAt: string;
        updatedAt: string;
    } | null;
    visits: {
        id: import("convex/values").GenericId<"visits">;
        dentistId: import("convex/values").GenericId<"dentists">;
        branchId: string;
        branchName: string | null;
        title: string | null;
        status: "draft" | "cancelled" | "scheduled" | "completed" | "no_show";
        scheduledAt: string | undefined;
        startTime: string | null;
        endTime: string | null;
        totalPrice: string;
        dentistName: string | null;
        isDentistArchived: boolean;
        commissionRate: number | null;
        notes: string | null;
        createdAt: string;
        updatedAt: string;
    }[];
    createdAt: string;
    updatedAt: string;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    title?: string | null | undefined;
    notes?: string | null | undefined;
    dentistId?: import("convex/values").GenericId<"dentists"> | undefined;
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"treatmentPlans">;
    patientId: import("convex/values").GenericId<"patients">;
    organizationId: import("convex/values").GenericId<"clinics">;
    title: string;
    invoice: {
        id: import("convex/values").GenericId<"invoices">;
        invoiceNumber: string;
        totalAmount: string;
        paidAmount: string;
        balance: string;
        status: "pending" | "partial" | "paid";
        createdAt: string;
        updatedAt: string;
    } | null;
    visits: {
        id: import("convex/values").GenericId<"visits">;
        dentistId: import("convex/values").GenericId<"dentists">;
        branchId: string;
        branchName: string | null;
        title: string | null;
        status: "draft" | "cancelled" | "scheduled" | "completed" | "no_show";
        scheduledAt: string | undefined;
        startTime: string | null;
        endTime: string | null;
        totalPrice: string;
        dentistName: string | null;
        isDentistArchived: boolean;
        commissionRate: number | null;
        notes: string | null;
        createdAt: string;
        updatedAt: string;
    }[];
    createdAt: string;
    updatedAt: string;
}>>;
export declare const cancel: import("convex/server").RegisteredMutation<"public", {
    cancellationReason?: string | undefined;
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans">;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans">;
}>>;
