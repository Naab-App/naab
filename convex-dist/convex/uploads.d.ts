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
export declare const generateUploadUrl: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    patientId?: import("convex/values").GenericId<"patients"> | undefined;
    category: "patient-photo" | "user-avatar" | "organization-logo" | "stock-image";
    contentType: string;
}, Promise<{
    uploadUrl: string;
    storageId: string;
}>>;
export declare const deleteFile: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    storageId: string;
}, Promise<{
    storageId: string;
}>>;
export declare const saveCurrentUserAvatar: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    storageId: string;
}, Promise<{
    storageId: string;
    imageUrl: string;
}>>;
export declare const removeCurrentUserAvatar: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    storageId: null;
    imageUrl: null;
}>>;
export declare const saveClinicLogo: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    storageId: string;
}, Promise<{
    storageId: string;
    logoUrl: string;
}>>;
export declare const removeClinicLogo: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    storageId: null;
    logoUrl: null;
}>>;
export declare const savePatientPhoto: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    storageId: string;
}, Promise<{
    storageId: string;
    photoUrl: string;
}>>;
export declare const removePatientPhoto: import("convex/server").RegisteredAction<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    patientId: import("convex/values").GenericId<"patients">;
}, Promise<{
    storageId: null;
    photoUrl: null;
}>>;
