import type { Id } from './_generated/dataModel';
export declare const listForPatient: import("convex/server").RegisteredQuery<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: Id<"patientAttachments">;
    patientId: Id<"patients">;
    organizationId: Id<"clinics">;
    key: Id<"_storage">;
    filename: string;
    contentType: string;
    size: number;
    thumbnailKey: null;
    notes: string | null;
    url: string | null;
    thumbnailUrl: null;
    createdAt: string;
    updatedAt: string;
}[]>>;
export declare const listPageForPatient: import("convex/server").RegisteredQuery<"public", {
    page?: number | undefined;
    limit?: number | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: {
        id: Id<"patientAttachments">;
        patientId: Id<"patients">;
        organizationId: Id<"clinics">;
        key: Id<"_storage">;
        filename: string;
        contentType: string;
        size: number;
        thumbnailKey: null;
        notes: string | null;
        url: string | null;
        thumbnailUrl: null;
        createdAt: string;
        updatedAt: string;
    }[];
    meta: import("./lib/listing").ListMeta;
}>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    attachmentId: import("convex/values").GenericId<"patientAttachments">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: Id<"patientAttachments">;
    patientId: Id<"patients">;
    organizationId: Id<"clinics">;
    key: Id<"_storage">;
    filename: string;
    contentType: string;
    size: number;
    thumbnailKey: null;
    notes: string | null;
    url: string | null;
    thumbnailUrl: null;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const generateUploadUrl: import("convex/server").RegisteredMutation<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    uploadUrl: string;
}>>;
export declare const confirmUpload: import("convex/server").RegisteredMutation<"public", {
    notes?: string | null | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    storageId: import("convex/values").GenericId<"_storage">;
    fileName: string;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: Id<"patientAttachments">;
    patientId: Id<"patients">;
    organizationId: Id<"clinics">;
    key: Id<"_storage">;
    filename: string;
    contentType: string;
    size: number;
    thumbnailKey: null;
    notes: string | null;
    url: string | null;
    thumbnailUrl: null;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    notes?: string | null | undefined;
    attachmentId: import("convex/values").GenericId<"patientAttachments">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: Id<"patientAttachments">;
    patientId: Id<"patients">;
    organizationId: Id<"clinics">;
    key: Id<"_storage">;
    filename: string;
    contentType: string;
    size: number;
    thumbnailKey: null;
    notes: string | null;
    url: string | null;
    thumbnailUrl: null;
    createdAt: string;
    updatedAt: string;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    attachmentId: import("convex/values").GenericId<"patientAttachments">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    attachmentId: import("convex/values").GenericId<"patientAttachments">;
}>>;
