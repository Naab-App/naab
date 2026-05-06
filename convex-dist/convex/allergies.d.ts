import type { Id } from './_generated/dataModel';
import { type AllergyDangerLevel } from './lib/clinical';
export type AllergySortBy = 'name' | 'dangerLevel' | 'description' | 'createdAt';
export interface AllergyDTO {
    id: Id<'allergies'>;
    name: string;
    description: string | null;
    dangerLevel: AllergyDangerLevel;
    organizationId: Id<'clinics'>;
    createdAt: string;
    updatedAt: string;
}
export declare const list: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    dangerLevel?: "danger" | "normal" | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    sortBy?: "name" | "createdAt" | "description" | "dangerLevel" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: AllergyDTO[];
}>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    allergyId: import("convex/values").GenericId<"allergies">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<AllergyDTO>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    description?: string | null | undefined;
    name: string;
    dangerLevel: "danger" | "normal";
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<AllergyDTO>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    description?: string | null | undefined;
    dangerLevel?: "danger" | "normal" | undefined;
    allergyId: import("convex/values").GenericId<"allergies">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<AllergyDTO>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    allergyId: import("convex/values").GenericId<"allergies">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    allergyId: import("convex/values").GenericId<"allergies">;
}>>;
export declare const ALLERGY_DANGER_LEVEL_VALUES: readonly ["danger", "normal"];
