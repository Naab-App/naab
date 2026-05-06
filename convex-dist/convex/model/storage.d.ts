import type { Id } from '../_generated/dataModel';
export declare const ALLOWED_IMAGE_TYPES: readonly ["image/jpeg", "image/png", "image/webp", "image/gif"];
export declare const IMAGE_SIZES: {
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
export declare const MAX_FILE_SIZE: number;
export declare const MAX_IMAGE_SIZE: number;
interface StorageCtx {
    db: {
        system: {
            get: (tableName: '_storage', storageId: Id<'_storage'>) => Promise<{
                contentType?: string | null;
                size?: number | null;
            } | null>;
        };
    };
    storage: {
        delete: (storageId: Id<'_storage'>) => Promise<void>;
        getUrl: (storageId: Id<'_storage'>) => Promise<string | null>;
    };
}
export declare function normaliseImageContentType(value: string | null): string | null;
export declare function safeDeleteStorage(ctx: {
    storage: {
        delete: (storageId: Id<'_storage'>) => Promise<void>;
    };
}, storageId: Id<'_storage'> | undefined | null): Promise<void>;
export declare function assertImageContentType(contentType: string | null): void;
export declare function assertFileSize(size: number, limit: number): void;
export declare function validateStoredImage(ctx: StorageCtx, storageId: Id<'_storage'>): Promise<{
    contentType: string;
    size: number;
    url: string;
}>;
export {};
