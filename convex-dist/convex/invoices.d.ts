import type { Doc } from './_generated/dataModel';
import { type ListMeta } from './lib/listing';
import { buildInvoiceReadModel } from './model/readModels';
type InvoiceReadModel = Awaited<ReturnType<typeof buildInvoiceReadModel>>;
interface InvoiceListResponse {
    data: InvoiceReadModel[];
    meta: ListMeta;
}
export declare const list: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"invoices">;
    _creationTime: number;
    deletedAt?: number | undefined;
    cancelledAt?: number | undefined;
    cancellationReason?: string | undefined;
    treatmentPlanId?: import("convex/values").GenericId<"treatmentPlans"> | undefined;
    visitId?: import("convex/values").GenericId<"visits"> | undefined;
    billingPatientId?: import("convex/values").GenericId<"patients"> | undefined;
    issuedAt?: number | undefined;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    status: "issued";
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
    totalAmount: number;
    invoiceNumber: string | number;
    paidAmount: number;
    refundedAmount: number;
}[]>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    invoiceId: import("convex/values").GenericId<"invoices">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"invoices">;
    _creationTime: number;
    deletedAt?: number | undefined;
    cancelledAt?: number | undefined;
    cancellationReason?: string | undefined;
    treatmentPlanId?: import("convex/values").GenericId<"treatmentPlans"> | undefined;
    visitId?: import("convex/values").GenericId<"visits"> | undefined;
    billingPatientId?: import("convex/values").GenericId<"patients"> | undefined;
    issuedAt?: number | undefined;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    status: "issued";
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
    totalAmount: number;
    invoiceNumber: string | number;
    paidAmount: number;
    refundedAmount: number;
}>>;
export declare const listDetailed: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"invoices">;
    invoiceNumber: string;
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
    organizationId: import("convex/values").GenericId<"clinics">;
    visitId: import("convex/values").GenericId<"visits"> | null;
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans"> | null;
    title: string;
    totalAmount: string;
    paidAmount: string;
    balance: string;
    status: "pending" | "partial" | "paid";
    billingTargetType: string;
    patient: {
        id: string;
        fullName: string;
        address: string | null;
        availableBalance: number;
    };
    billingPatient: {
        id: string;
        fullName: string;
        address: string | null;
        availableBalance: number;
    };
    familyHeadPatient: {
        id: string;
        fullName: string;
        address: string | null;
        availableBalance: number;
    } | null;
    billingPatientOverrideId: import("convex/values").GenericId<"patients"> | null;
    branchName: string | null;
    visitDetails: {
        id: import("convex/values").GenericId<"visits">;
        title: string | null;
        dentistName: string | null;
        branchName: string | null;
    } | null;
    visit: {
        id: import("convex/values").GenericId<"visits">;
        title: string | null;
        dentistId: import("convex/values").GenericId<"dentists">;
        dentistName: string | null;
        commissionRate: number | null;
        startTime: string | null;
        scheduledAt: string | null;
        branchName: string | null;
        notes: string | null;
    } | null;
    treatmentPlan: {
        id: import("convex/values").GenericId<"treatmentPlans">;
        title: string | null;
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
    treatments: {
        effectivePrice: string;
        id: string;
        treatmentName: string;
        toothNumber: number;
        dentistId: Doc<"dentists">["_id"];
    }[];
    payments: {
        id: import("convex/values").GenericId<"payments">;
        invoiceId: import("convex/values").GenericId<"invoices">;
        patientId: import("convex/values").GenericId<"patients">;
        paidByPatientId: import("convex/values").GenericId<"patients">;
        paidByPatientName: string;
        organizationId: import("convex/values").GenericId<"clinics">;
        paymentNumber: number;
        amount: string;
        paymentMethod: string;
        sourceType: string;
        isReadOnly: boolean;
        reference: null;
        receivedAt: string;
        notes: string | null;
        createdAt: string;
        updatedAt: string;
        viewerDentistShare: string | undefined;
    }[];
    totalDurationMinutes: number;
    createdAt: string;
    updatedAt: string;
}[]>>;
export declare const listDetailedPage: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    status?: "pending" | "partial" | "paid" | undefined;
    patientId?: import("convex/values").GenericId<"patients"> | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "createdAt" | "address" | "status" | "balance" | "totalAmount" | "invoiceNumber" | "patientName" | "branchName" | "dentistName" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<InvoiceListResponse>>;
export declare const getDetailed: import("convex/server").RegisteredQuery<"public", {
    invoiceId: import("convex/values").GenericId<"invoices">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"invoices">;
    invoiceNumber: string;
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
    organizationId: import("convex/values").GenericId<"clinics">;
    visitId: import("convex/values").GenericId<"visits"> | null;
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans"> | null;
    title: string;
    totalAmount: string;
    paidAmount: string;
    balance: string;
    status: "pending" | "partial" | "paid";
    billingTargetType: string;
    patient: {
        id: string;
        fullName: string;
        address: string | null;
        availableBalance: number;
    };
    billingPatient: {
        id: string;
        fullName: string;
        address: string | null;
        availableBalance: number;
    };
    familyHeadPatient: {
        id: string;
        fullName: string;
        address: string | null;
        availableBalance: number;
    } | null;
    billingPatientOverrideId: import("convex/values").GenericId<"patients"> | null;
    branchName: string | null;
    visitDetails: {
        id: import("convex/values").GenericId<"visits">;
        title: string | null;
        dentistName: string | null;
        branchName: string | null;
    } | null;
    visit: {
        id: import("convex/values").GenericId<"visits">;
        title: string | null;
        dentistId: import("convex/values").GenericId<"dentists">;
        dentistName: string | null;
        commissionRate: number | null;
        startTime: string | null;
        scheduledAt: string | null;
        branchName: string | null;
        notes: string | null;
    } | null;
    treatmentPlan: {
        id: import("convex/values").GenericId<"treatmentPlans">;
        title: string | null;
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
    treatments: {
        effectivePrice: string;
        id: string;
        treatmentName: string;
        toothNumber: number;
        dentistId: Doc<"dentists">["_id"];
    }[];
    payments: {
        id: import("convex/values").GenericId<"payments">;
        invoiceId: import("convex/values").GenericId<"invoices">;
        patientId: import("convex/values").GenericId<"patients">;
        paidByPatientId: import("convex/values").GenericId<"patients">;
        paidByPatientName: string;
        organizationId: import("convex/values").GenericId<"clinics">;
        paymentNumber: number;
        amount: string;
        paymentMethod: string;
        sourceType: string;
        isReadOnly: boolean;
        reference: null;
        receivedAt: string;
        notes: string | null;
        createdAt: string;
        updatedAt: string;
        viewerDentistShare: string | undefined;
    }[];
    totalDurationMinutes: number;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const updateBillingPatient: import("convex/server").RegisteredMutation<"public", {
    billingPatientId: import("convex/values").GenericId<"patients"> | null;
    invoiceId: import("convex/values").GenericId<"invoices">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"invoices">;
    invoiceNumber: string;
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
    organizationId: import("convex/values").GenericId<"clinics">;
    visitId: import("convex/values").GenericId<"visits"> | null;
    treatmentPlanId: import("convex/values").GenericId<"treatmentPlans"> | null;
    title: string;
    totalAmount: string;
    paidAmount: string;
    balance: string;
    status: "pending" | "partial" | "paid";
    billingTargetType: string;
    patient: {
        id: string;
        fullName: string;
        address: string | null;
        availableBalance: number;
    };
    billingPatient: {
        id: string;
        fullName: string;
        address: string | null;
        availableBalance: number;
    };
    familyHeadPatient: {
        id: string;
        fullName: string;
        address: string | null;
        availableBalance: number;
    } | null;
    billingPatientOverrideId: import("convex/values").GenericId<"patients"> | null;
    branchName: string | null;
    visitDetails: {
        id: import("convex/values").GenericId<"visits">;
        title: string | null;
        dentistName: string | null;
        branchName: string | null;
    } | null;
    visit: {
        id: import("convex/values").GenericId<"visits">;
        title: string | null;
        dentistId: import("convex/values").GenericId<"dentists">;
        dentistName: string | null;
        commissionRate: number | null;
        startTime: string | null;
        scheduledAt: string | null;
        branchName: string | null;
        notes: string | null;
    } | null;
    treatmentPlan: {
        id: import("convex/values").GenericId<"treatmentPlans">;
        title: string | null;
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
    treatments: {
        effectivePrice: string;
        id: string;
        treatmentName: string;
        toothNumber: number;
        dentistId: Doc<"dentists">["_id"];
    }[];
    payments: {
        id: import("convex/values").GenericId<"payments">;
        invoiceId: import("convex/values").GenericId<"invoices">;
        patientId: import("convex/values").GenericId<"patients">;
        paidByPatientId: import("convex/values").GenericId<"patients">;
        paidByPatientName: string;
        organizationId: import("convex/values").GenericId<"clinics">;
        paymentNumber: number;
        amount: string;
        paymentMethod: string;
        sourceType: string;
        isReadOnly: boolean;
        reference: null;
        receivedAt: string;
        notes: string | null;
        createdAt: string;
        updatedAt: string;
        viewerDentistShare: string | undefined;
    }[];
    totalDurationMinutes: number;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    treatmentPlanId?: import("convex/values").GenericId<"treatmentPlans"> | undefined;
    visitId?: import("convex/values").GenericId<"visits"> | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    invoiceId: import("convex/values").GenericId<"invoices">;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    transferPaidAmountToBalance?: boolean | undefined;
    invoiceId: import("convex/values").GenericId<"invoices">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    invoiceId: import("convex/values").GenericId<"invoices">;
}>>;
export {};
