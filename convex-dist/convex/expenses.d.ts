import { type ClinicQueryCtx } from './functions';
import { type ListMeta, type SortOrder } from './lib/listing';
import { buildExpenseReadModel } from './model/readModels';
type ExpenseReadModel = Awaited<ReturnType<typeof buildExpenseReadModel>>;
export interface ExpenseListResponse {
    data: ExpenseReadModel[];
    meta: ListMeta;
}
export interface ExpenseDetailedPageArgs {
    page?: number;
    limit?: number;
    category?: 'stock_purchase' | 'other';
    search?: string;
    filter?: string;
    sortBy?: 'category' | 'totalAmount' | 'createdAt';
    sortOrder?: SortOrder;
}
export declare const list: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"expenses">;
    _creationTime: number;
    deletedAt?: number | undefined;
    notes?: string | undefined;
    branchId?: import("convex/values").GenericId<"branches"> | undefined;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    title: string;
    category: "other" | "stock_purchase";
    totalAmount: number;
}[]>>;
export declare const listDetailed: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"expenses">;
    organizationId: import("convex/values").GenericId<"clinics">;
    branchId: string | null;
    branchName: string;
    category: "other" | "stock_purchase";
    totalAmount: string;
    notes: string | null;
    items: {
        id: import("convex/values").GenericId<"expenseItems">;
        expenseId: import("convex/values").GenericId<"expenses">;
        stockItemId: string | import("convex/values").GenericId<"stockItems">;
        stockItemName: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        createdAt: string;
        updatedAt: string;
    }[];
    createdAt: string;
    updatedAt: string;
}[]>>;
export declare function buildExpenseDetailedPage(ctx: ClinicQueryCtx, args: ExpenseDetailedPageArgs): Promise<ExpenseListResponse>;
export declare const listDetailedPage: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    category?: "other" | "stock_purchase" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "createdAt" | "category" | "totalAmount" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<ExpenseListResponse>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    expenseId: import("convex/values").GenericId<"expenses">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"expenses">;
    organizationId: import("convex/values").GenericId<"clinics">;
    branchId: string | null;
    branchName: string;
    category: "other" | "stock_purchase";
    totalAmount: string;
    notes: string | null;
    items: {
        id: import("convex/values").GenericId<"expenseItems">;
        expenseId: import("convex/values").GenericId<"expenses">;
        stockItemId: string | import("convex/values").GenericId<"stockItems">;
        stockItemName: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        createdAt: string;
        updatedAt: string;
    }[];
    createdAt: string;
    updatedAt: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    title?: string | undefined;
    notes?: string | undefined;
    branchId?: string | undefined;
    totalAmount?: number | undefined;
    category: "other" | "stock_purchase";
    items: {
        description?: string | undefined;
        stockItemId?: import("convex/values").GenericId<"stockItems"> | undefined;
        quantity?: number | undefined;
        unitCost?: number | undefined;
        totalCost?: number | undefined;
    }[];
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"expenses">;
    organizationId: import("convex/values").GenericId<"clinics">;
    branchId: string | null;
    branchName: string;
    category: "other" | "stock_purchase";
    totalAmount: string;
    notes: string | null;
    items: {
        id: import("convex/values").GenericId<"expenseItems">;
        expenseId: import("convex/values").GenericId<"expenses">;
        stockItemId: string | import("convex/values").GenericId<"stockItems">;
        stockItemName: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        createdAt: string;
        updatedAt: string;
    }[];
    createdAt: string;
    updatedAt: string;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    expenseId: import("convex/values").GenericId<"expenses">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    expenseId: import("convex/values").GenericId<"expenses">;
}>>;
export {};
