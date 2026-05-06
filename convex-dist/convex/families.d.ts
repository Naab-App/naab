import type { Id } from './_generated/dataModel';
import { type ListMeta } from './lib/listing';
interface FamilyMemberDto {
    id: Id<'patients'>;
    fullName: string;
    isHead: boolean;
}
interface FamilyDto {
    id: Id<'families'>;
    name: string;
    headPatientId: Id<'patients'> | null;
    headPatientName: string | null;
    color: string;
    organizationId: Id<'clinics'>;
    memberCount: number;
    members?: FamilyMemberDto[];
    createdAt: string;
    updatedAt: string;
}
interface FamilyListResponse {
    data: FamilyDto[];
    meta: ListMeta;
}
export declare const list: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    sortOrder?: "asc" | "desc" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    sortBy?: "name" | "headPatientName" | "memberCount" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<FamilyListResponse>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    familyId: import("convex/values").GenericId<"families">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<FamilyDto>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    headPatientId?: import("convex/values").GenericId<"patients"> | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    familyId: import("convex/values").GenericId<"families">;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    name?: string | undefined;
    headPatientId?: import("convex/values").GenericId<"patients"> | null | undefined;
    familyId: import("convex/values").GenericId<"families">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    familyId: import("convex/values").GenericId<"families">;
}>>;
export declare const manageMembers: import("convex/server").RegisteredMutation<"public", {
    headPatientId?: import("convex/values").GenericId<"patients"> | null | undefined;
    familyId: import("convex/values").GenericId<"families">;
    memberPatientIds: import("convex/values").GenericId<"patients">[];
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    familyId: import("convex/values").GenericId<"families">;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    familyId: import("convex/values").GenericId<"families">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    familyId: import("convex/values").GenericId<"families">;
}>>;
export {};
