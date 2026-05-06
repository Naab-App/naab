import { type ClinicQueryCtx } from './functions';
import { type SortOrder } from './lib/listing';
export interface TransactionRow {
    paymentId: string;
    invoiceId: string;
    invoiceNumber: string;
    patientName: string;
    totalAmount: string;
    clinicShare: string;
    dentistShare: string;
    receivedAt: string;
}
type DentistAggRowSort = 'dentistName' | 'commissionRate' | 'visitCount' | 'totalEarnings' | undefined;
type TransactionRowSort = 'createdAt' | 'receivedAt' | 'invoiceNumber' | 'totalAmount' | 'clinicShare' | 'dentistShare' | undefined;
export declare const treasurySummaryArgs: {
    startDate: import("convex/values").VString<string | undefined, "optional">;
    endDate: import("convex/values").VString<string | undefined, "optional">;
    search: import("convex/values").VString<string | undefined, "optional">;
    filter: import("convex/values").VString<string | undefined, "optional">;
    dentistSortBy: import("convex/values").VUnion<"commissionRate" | "visitCount" | "dentistName" | "totalEarnings" | undefined, [import("convex/values").VLiteral<"dentistName", "required">, import("convex/values").VLiteral<"commissionRate", "required">, import("convex/values").VLiteral<"visitCount", "required">, import("convex/values").VLiteral<"totalEarnings", "required">], "optional", never>;
    dentistSortOrder: import("convex/values").VId<"asc" | "desc" | undefined, "optional"> | import("convex/values").VString<"asc" | "desc" | undefined, "optional"> | import("convex/values").VFloat64<"asc" | "desc" | undefined, "optional"> | import("convex/values").VInt64<"asc" | "desc" | undefined, "optional"> | import("convex/values").VBoolean<"asc" | "desc" | undefined, "optional"> | import("convex/values").VNull<"asc" | "desc" | undefined, "optional"> | import("convex/values").VAny<"asc" | "desc" | undefined, "optional", string> | import("convex/values").VLiteral<"asc" | "desc" | undefined, "optional"> | import("convex/values").VBytes<"asc" | "desc" | undefined, "optional"> | import("convex/values").VObject<"asc" | "desc" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"asc" | "desc" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"asc" | "desc" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"asc" | "desc" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
    transactionSortBy: import("convex/values").VUnion<"createdAt" | "totalAmount" | "invoiceNumber" | "receivedAt" | "clinicShare" | "dentistShare" | undefined, [import("convex/values").VLiteral<"createdAt", "required">, import("convex/values").VLiteral<"receivedAt", "required">, import("convex/values").VLiteral<"invoiceNumber", "required">, import("convex/values").VLiteral<"totalAmount", "required">, import("convex/values").VLiteral<"clinicShare", "required">, import("convex/values").VLiteral<"dentistShare", "required">], "optional", never>;
    transactionSortOrder: import("convex/values").VId<"asc" | "desc" | undefined, "optional"> | import("convex/values").VString<"asc" | "desc" | undefined, "optional"> | import("convex/values").VFloat64<"asc" | "desc" | undefined, "optional"> | import("convex/values").VInt64<"asc" | "desc" | undefined, "optional"> | import("convex/values").VBoolean<"asc" | "desc" | undefined, "optional"> | import("convex/values").VNull<"asc" | "desc" | undefined, "optional"> | import("convex/values").VAny<"asc" | "desc" | undefined, "optional", string> | import("convex/values").VLiteral<"asc" | "desc" | undefined, "optional"> | import("convex/values").VBytes<"asc" | "desc" | undefined, "optional"> | import("convex/values").VObject<"asc" | "desc" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"asc" | "desc" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"asc" | "desc" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"asc" | "desc" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
};
export interface TreasurySummaryArgs {
    startDate?: string;
    endDate?: string;
    search?: string;
    filter?: string;
    dentistSortBy?: Exclude<DentistAggRowSort, undefined>;
    dentistSortOrder?: SortOrder;
    transactionSortBy?: Exclude<TransactionRowSort, undefined>;
    transactionSortOrder?: SortOrder;
}
export declare function buildTreasuryDentistInformation(ctx: ClinicQueryCtx, args: TreasurySummaryArgs): Promise<{
    byDentist: {
        dentistId: string;
        dentistName: string;
        commissionRate: number;
        totalEarnings: string;
        procedureCount: number;
    }[];
}>;
export declare function buildTreasuryFinancialSummary(ctx: ClinicQueryCtx, args: TreasurySummaryArgs): Promise<{
    totalRevenue: string;
    clinicRevenue: string;
    dentistPayouts: string;
    totalExpenses: string;
    netClinicRevenue: string;
    recentTransactions: TransactionRow[];
}>;
export declare function buildTreasurySummary(ctx: ClinicQueryCtx, args: TreasurySummaryArgs): Promise<{
    totalRevenue: string;
    clinicRevenue: string;
    dentistPayouts: string;
    totalExpenses: string;
    netClinicRevenue: string;
    byDentist: {
        dentistId: string;
        dentistName: string;
        commissionRate: number;
        totalEarnings: string;
        procedureCount: number;
    }[];
    recentTransactions: TransactionRow[];
}>;
export declare const getSummary: import("convex/server").RegisteredQuery<"public", {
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
    byDentist: {
        dentistId: string;
        dentistName: string;
        commissionRate: number;
        totalEarnings: string;
        procedureCount: number;
    }[];
    recentTransactions: TransactionRow[];
}>>;
export {};
