import type { Id } from "./_generated/dataModel";
export declare const insertAttachment: import("convex/server").RegisteredMutation<"internal", {
    notes?: string | null | undefined;
    clinicId: import("convex/values").GenericId<"clinics">;
    patientId: import("convex/values").GenericId<"patients">;
    storageId: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    uploadedBy: import("convex/values").GenericId<"users">;
}, Promise<{
    id: Id<"patientAttachments">;
    patientId: Id<"patients">;
    organizationId: Id<"clinics">;
    key: string;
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
export declare const listForPatient: import("convex/server").RegisteredQuery<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: Id<"patientAttachments">;
    patientId: Id<"patients">;
    organizationId: Id<"clinics">;
    key: string;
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
        key: string;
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
    key: string;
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
export declare const generateUploadUrl: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    contentType: string;
}, Promise<{
    uploadUrl: string;
    storageId: string;
}>>;
export declare const confirmUpload: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    notes?: string | null | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    storageId: string;
    fileName: string;
}, Promise<{
    id: import("convex/values").GenericId<"patientAttachments">;
    createdAt: string;
    updatedAt: string;
    notes: string | null;
    patientId: import("convex/values").GenericId<"patients">;
    url: string | null;
    key: string;
    organizationId: import("convex/values").GenericId<"clinics">;
    filename: string;
    contentType: string;
    size: number;
    thumbnailKey: string | null;
    thumbnailUrl: string | null;
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    notes?: string | null | undefined;
    attachmentId: import("convex/values").GenericId<"patientAttachments">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    id: Id<"patientAttachments">;
    patientId: Id<"patients">;
    organizationId: Id<"clinics">;
    key: string;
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
