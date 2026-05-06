import type { Id } from './_generated/dataModel';
import { type ListMeta } from './lib/listing';
type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
interface BranchStockRowDto {
    id: Id<'branchStock'>;
    stockItemId: Id<'stockItems'>;
    branchId: string;
    branchName: string;
    quantity: number;
    status: StockStatus;
    createdAt: string;
    updatedAt: string;
}
interface StockListItemDto {
    id: Id<'stockItems'>;
    organizationId: Id<'clinics'>;
    name: string;
    quantity: number;
    totalQuantity: number;
    lowStockThreshold: number;
    status: StockStatus;
    assetValue: string;
    imageStorageId: Id<'_storage'> | null;
    imageUrl: string | null;
    description: string | null;
    tags: string[] | null;
    createdAt: string;
    updatedAt: string;
}
interface StockDetailDto extends StockListItemDto {
    unit: string | null;
    isActive: boolean;
    branchStocks: BranchStockRowDto[];
}
interface StockListResponse {
    data: StockListItemDto[];
    meta: ListMeta;
}
interface BranchStockListResponse {
    data: BranchStockRowDto[];
}
interface BulkRestockResponse {
    success: boolean;
    updatedCount: number;
    branchId: string;
    expenseId?: Id<'expenses'>;
}
export declare const list: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    imageUrl: string | null;
    _id: import("convex/values").GenericId<"stockItems">;
    _creationTime: number;
    imageStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
    deletedAt?: number | undefined;
    description?: string | undefined;
    unit?: string | undefined;
    lowStockThreshold?: number | undefined;
    assetValue?: number | undefined;
    name: string;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    isActive: boolean;
}[]>>;
export declare const listPage: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    status?: "in_stock" | "low_stock" | "out_of_stock" | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    branchId?: string | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "name" | "createdAt" | "updatedAt" | "quantity" | "assetValue" | undefined;
    excludeOutOfStock?: string | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<StockListResponse>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    stockItemId: import("convex/values").GenericId<"stockItems">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<StockDetailDto>>;
export declare const getBranchStock: import("convex/server").RegisteredQuery<"public", {
    branchId: string;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    branchId: string;
    _id: import("convex/values").GenericId<"branchStock">;
    _creationTime: number;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    stockItemId: import("convex/values").GenericId<"stockItems">;
    physicalQuantity: number;
}[]>>;
export declare const generateUploadUrl: import("convex/server").RegisteredMutation<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    uploadUrl: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    imageStorageId?: import("convex/values").GenericId<"_storage"> | null | undefined;
    description?: string | null | undefined;
    isActive?: boolean | undefined;
    unit?: string | null | undefined;
    lowStockThreshold?: number | undefined;
    assetValue?: number | undefined;
    branchStocks?: {
        branchId: string;
        quantity: number;
    }[] | undefined;
    name: string;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    stockItemId: Id<"stockItems">;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    imageStorageId?: import("convex/values").GenericId<"_storage"> | null | undefined;
    description?: string | null | undefined;
    isActive?: boolean | undefined;
    unit?: string | null | undefined;
    lowStockThreshold?: number | undefined;
    assetValue?: number | undefined;
    stockItemId: import("convex/values").GenericId<"stockItems">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    stockItemId: Id<"stockItems">;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    stockItemId: import("convex/values").GenericId<"stockItems">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    stockItemId: Id<"stockItems">;
}>>;
export declare const restock: import("convex/server").RegisteredMutation<"public", {
    branchId: string;
    stockItemId: import("convex/values").GenericId<"stockItems">;
    quantity: number;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    branchStockId: import("convex/values").GenericId<"branchStock">;
}>>;
export declare const listPageForActiveClinic: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    status?: "in_stock" | "low_stock" | "out_of_stock" | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    branchId?: string | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "name" | "createdAt" | "updatedAt" | "quantity" | "assetValue" | undefined;
    excludeOutOfStock?: string | undefined;
}, Promise<StockListResponse>>;
export declare const getForActiveClinic: import("convex/server").RegisteredQuery<"public", {
    stockItemId: string;
}, Promise<StockDetailDto>>;
export declare const getBranchStocksForActiveClinic: import("convex/server").RegisteredQuery<"public", {
    stockItemId: string;
}, Promise<BranchStockListResponse>>;
export declare const generateUploadUrlForActiveClinic: import("convex/server").RegisteredMutation<"public", {}, Promise<{
    uploadUrl: string;
}>>;
export declare const createForActiveClinic: import("convex/server").RegisteredMutation<"public", {
    imageStorageId?: import("convex/values").GenericId<"_storage"> | null | undefined;
    description?: string | null | undefined;
    isActive?: boolean | undefined;
    unit?: string | null | undefined;
    lowStockThreshold?: number | undefined;
    assetValue?: number | undefined;
    branchStocks?: {
        branchId: string;
        quantity: number;
    }[] | undefined;
    name: string;
}, Promise<StockDetailDto>>;
export declare const updateForActiveClinic: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    imageStorageId?: import("convex/values").GenericId<"_storage"> | null | undefined;
    description?: string | null | undefined;
    isActive?: boolean | undefined;
    unit?: string | null | undefined;
    lowStockThreshold?: number | undefined;
    assetValue?: number | undefined;
    stockItemId: string;
}, Promise<StockDetailDto>>;
export declare const removeForActiveClinic: import("convex/server").RegisteredMutation<"public", {
    stockItemId: string;
}, Promise<{
    stockItemId: Id<"stockItems">;
}>>;
export declare const addBranchStockForActiveClinic: import("convex/server").RegisteredMutation<"public", {
    branchId: string;
    stockItemId: string;
    quantity: number;
}, Promise<BranchStockRowDto>>;
export declare const updateBranchStockForActiveClinic: import("convex/server").RegisteredMutation<"public", {
    branchId: string;
    stockItemId: string;
    quantity: number;
}, Promise<BranchStockRowDto>>;
export declare const bulkRestockForActiveClinic: import("convex/server").RegisteredMutation<"public", {
    notes?: string | undefined;
    recordExpense?: boolean | undefined;
    branchId: string;
    items: {
        stockItemId: string;
        quantity: number;
    }[];
}, Promise<BulkRestockResponse>>;
export {};
