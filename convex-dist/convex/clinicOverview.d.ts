export declare const getDentistInformation: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    search?: string | undefined;
    startDate?: string | undefined;
    endDate?: string | undefined;
    dentistSortBy?: "commissionRate" | "visitCount" | "dentistName" | "totalEarnings" | undefined;
    dentistSortOrder?: "asc" | "desc" | undefined;
    transactionSortBy?: "createdAt" | "totalAmount" | "invoiceNumber" | "receivedAt" | "clinicShare" | "dentistShare" | undefined;
    transactionSortOrder?: "asc" | "desc" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    byDentist: {
        dentistId: string;
        dentistName: string;
        commissionRate: number;
        totalEarnings: string;
        procedureCount: number;
    }[];
}>>;
export declare const getFinancialSummary: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    search?: string | undefined;
    startDate?: string | undefined;
    endDate?: string | undefined;
    dentistSortBy?: "commissionRate" | "visitCount" | "dentistName" | "totalEarnings" | undefined;
    dentistSortOrder?: "asc" | "desc" | undefined;
    transactionSortBy?: "createdAt" | "totalAmount" | "invoiceNumber" | "receivedAt" | "clinicShare" | "dentistShare" | undefined;
    transactionSortOrder?: "asc" | "desc" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    totalRevenue: string;
    clinicRevenue: string;
    dentistPayouts: string;
    totalExpenses: string;
    netClinicRevenue: string;
    recentTransactions: import("./treasury").TransactionRow[];
}>>;
export declare const listFinancialExpenses: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    category?: "other" | "stock_purchase" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "createdAt" | "category" | "totalAmount" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<import("./expenses").ExpenseListResponse>>;
