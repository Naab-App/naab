import type { Id } from "./_generated/dataModel";
import { mapLegacyInvoiceStatus, mapVisitStatus } from "./model/readModels";
type PopularTreatmentRow = {
    title: string;
    count: number;
};
export declare const getKpiStats: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    revenue: {
        total: number;
        paymentsCount: number;
    };
    outstandingInvoices: {
        total: number;
        count: number;
    };
    myPatients: {
        count: number;
    };
}>>;
export declare const getSalesStats: import("convex/server").RegisteredQuery<"public", {
    timezoneOffsetMinutes?: number | undefined;
    referenceTimestamp: number;
}, Promise<{
    totalSales: number;
    totalPayments: number;
    totalUnpaid: number;
    period: {
        start: string;
        end: string;
    };
}>>;
export declare const getPopularTreatments: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    data: PopularTreatmentRow[];
}>>;
export declare const getCashFlow: import("convex/server").RegisteredQuery<"public", {
    period?: "weekly" | "monthly" | undefined;
    referenceTimestamp: number;
}, Promise<{
    data: CashFlowBucket[];
    total: number;
    totalExpense: number;
}>>;
export declare const getStockOverview: import("convex/server").RegisteredQuery<"public", {
    branchId?: string | undefined;
}, Promise<{
    counts: {
        total: number;
        available: number;
        lowStock: number;
        outOfStock: number;
    };
    criticalItems: StockCriticalItem[];
    branches: {
        id: string;
        name: string;
        code: string;
        address: string | null;
    }[];
}>>;
export declare const getStockOverviewForActiveClinic: import("convex/server").RegisteredQuery<"public", {
    branchId?: string | undefined;
}, Promise<{
    counts: {
        total: number;
        available: number;
        lowStock: number;
        outOfStock: number;
    };
    criticalItems: StockCriticalItem[];
    branches: {
        id: string;
        name: string;
        code: string;
        address: string | null;
    }[];
}>>;
export declare const getTodayVisits: import("convex/server").RegisteredQuery<"public", {
    referenceTimestamp?: number | undefined;
    currentTimestamp?: number | undefined;
    timezoneOffsetMinutes?: number | undefined;
}, Promise<TodayVisitRow[]>>;
export declare const listPatients: import("convex/server").RegisteredQuery<"public", {
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    sortBy?: "phone" | "createdAt" | "fullName" | "gender" | "lastVisitAt" | undefined;
    activityFilter?: "recently_visited" | "idle" | "no_visits" | undefined;
    referenceTimestamp: number;
    paginationOpts: {
        id?: number;
        endCursor?: string | null;
        maximumRowsRead?: number;
        maximumBytesRead?: number;
        numItems: number;
        cursor: string | null;
    };
}, Promise<{
    page: DashboardPatientRow[];
    isDone: boolean;
    continueCursor: string;
    totalCount: number;
}>>;
type CashFlowBucket = {
    periodStart: string;
    periodEnd: string;
    label: string;
    amount: number;
    expense: number;
};
type StockCriticalItem = {
    stockItemId: Id<"stockItems">;
    stockItemName: string;
    branchId: string;
    branchName: string;
    quantity: number;
    assetValue: string;
    status: "low_stock" | "out_of_stock";
};
type DashboardPatientRow = {
    id: Id<"patients">;
    fullName: string;
    customId: string | null;
    phone: string | null;
    gender: "male" | "female" | "other" | null;
    lastVisitAt: number | null;
    createdAt: number;
};
type TodayVisitRow = {
    id: Id<"visits">;
    patientId: Id<"patients">;
    dentistId: Id<"dentists">;
    branchId: string;
    organizationId: Id<"clinics">;
    patientName: string;
    dentistName: string;
    status: ReturnType<typeof mapVisitStatus>;
    scheduledAt: number;
    endTime: number | null;
    patientArrivedAt: number | null;
    title: string | null;
    notes: string | null;
    totalPrice: number;
    invoiceId: Id<"invoices"> | null;
    invoiceStatus: ReturnType<typeof mapLegacyInvoiceStatus>;
    invoicePaidAmount: number | null;
};
export {};
