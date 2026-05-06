import type { Doc } from './_generated/dataModel';
import { type ListMeta } from './lib/listing';
declare function toTreatmentDto(treatment: Doc<'treatments'>): {
    id: string;
    organizationId: string;
    name: string;
    code: string | null;
    description: string | null;
    color: string;
    price: string;
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};
declare function toTreatmentSummaryDto(treatment: Doc<'treatments'>): {
    id: string;
    name: string;
    code: string | null;
    color: string;
    price: string;
    isActive: boolean;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
};
type TreatmentDto = ReturnType<typeof toTreatmentDto>;
type TreatmentSummaryDto = ReturnType<typeof toTreatmentSummaryDto>;
interface TreatmentListResponse {
    data: TreatmentDto[];
    meta: ListMeta;
}
interface TreatmentSummaryListResponse {
    data: TreatmentSummaryDto[];
}
export declare const list: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    isActive?: boolean | undefined;
    search?: string | undefined;
    sortBy?: "name" | "createdAt" | "updatedAt" | "code" | "color" | "price" | "sortOrder" | "isActive" | undefined;
}, Promise<{
    id: string;
    organizationId: string;
    name: string;
    code: string | null;
    description: string | null;
    color: string;
    price: string;
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}[]>>;
export declare const listPage: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    isActive?: boolean | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "name" | "createdAt" | "updatedAt" | "code" | "color" | "price" | "sortOrder" | "isActive" | undefined;
}, Promise<TreatmentListResponse>>;
export declare const summary: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    isActive?: boolean | undefined;
    search?: string | undefined;
}, Promise<TreatmentSummaryListResponse>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    treatmentId: import("convex/values").GenericId<"treatments">;
}, Promise<{
    id: string;
    organizationId: string;
    name: string;
    code: string | null;
    description: string | null;
    color: string;
    price: string;
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    code?: string | null | undefined;
    description?: string | null | undefined;
    color?: string | null | undefined;
    sortOrder?: number | undefined;
    isActive?: boolean | undefined;
    name: string;
    price: number;
}, Promise<{
    treatmentId: import("convex/values").GenericId<"treatments">;
    id: string;
    organizationId: string;
    name: string;
    code: string | null;
    description: string | null;
    color: string;
    price: string;
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    code?: string | null | undefined;
    description?: string | null | undefined;
    color?: string | null | undefined;
    price?: number | undefined;
    sortOrder?: number | undefined;
    isActive?: boolean | undefined;
    treatmentId: import("convex/values").GenericId<"treatments">;
}, Promise<{
    treatmentId: import("convex/values").GenericId<"treatments">;
    id: string;
    organizationId: string;
    name: string;
    code: string | null;
    description: string | null;
    color: string;
    price: string;
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    treatmentId: import("convex/values").GenericId<"treatments">;
}, Promise<{
    treatmentId: import("convex/values").GenericId<"treatments">;
}>>;
export {};
