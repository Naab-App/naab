import type { Id } from './_generated/dataModel';
export interface SavedFilterDTO {
    id: Id<'savedFilters'>;
    name: string;
    feature: string;
    filterData: unknown;
    organizationId: Id<'clinics'>;
    createdBy: Id<'users'>;
    createdAt: string;
    updatedAt: string;
}
export declare const list: import("convex/server").RegisteredQuery<"public", {
    feature: string;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<SavedFilterDTO[]>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    filterId: import("convex/values").GenericId<"savedFilters">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<SavedFilterDTO>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    name: string;
    feature: string;
    filterData: any;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<SavedFilterDTO>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    filterData?: any;
    filterId: import("convex/values").GenericId<"savedFilters">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<SavedFilterDTO>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    filterId: import("convex/values").GenericId<"savedFilters">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    filterId: Id<"savedFilters">;
}>>;
