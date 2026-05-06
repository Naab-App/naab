export declare const getConfig: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    enabled: boolean;
    maxFileSize: number;
    maxImageSize: number;
    allowedImageTypes: ("image/jpeg" | "image/png" | "image/webp" | "image/gif")[];
    imageSizes: {
        readonly thumbnail: {
            readonly width: 200;
            readonly height: 200;
        };
        readonly small: {
            readonly width: 400;
            readonly height: 400;
        };
        readonly medium: {
            readonly width: 800;
            readonly height: 800;
        };
        readonly large: {
            readonly width: 1200;
            readonly height: 1200;
        };
    };
}>>;
export declare const generateUploadUrl: import("convex/server").RegisteredMutation<"public", {
    category: "patient-photo" | "user-avatar" | "organization-logo" | "stock-image";
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    uploadUrl: string;
}>>;
export declare const deleteFile: import("convex/server").RegisteredMutation<"public", {
    storageId: import("convex/values").GenericId<"_storage">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    storageId: import("convex/values").GenericId<"_storage">;
}>>;
export declare const saveCurrentUserAvatar: import("convex/server").RegisteredMutation<"public", {
    storageId: import("convex/values").GenericId<"_storage">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    storageId: import("convex/values").GenericId<"_storage">;
    imageUrl: string;
}>>;
export declare const removeCurrentUserAvatar: import("convex/server").RegisteredMutation<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    storageId: null;
    imageUrl: null;
}>>;
export declare const saveClinicLogo: import("convex/server").RegisteredMutation<"public", {
    storageId: import("convex/values").GenericId<"_storage">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    storageId: import("convex/values").GenericId<"_storage">;
    logoUrl: string;
}>>;
export declare const removeClinicLogo: import("convex/server").RegisteredMutation<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    storageId: null;
    logoUrl: null;
}>>;
export declare const savePatientPhoto: import("convex/server").RegisteredMutation<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    storageId: import("convex/values").GenericId<"_storage">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    storageId: import("convex/values").GenericId<"_storage">;
    photoUrl: string;
}>>;
export declare const removePatientPhoto: import("convex/server").RegisteredMutation<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    storageId: null;
    photoUrl: null;
}>>;
