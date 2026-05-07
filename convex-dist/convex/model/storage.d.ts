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
export declare function normaliseImageContentType(value: string | null): string | null;
export declare function assertImageContentType(contentType: string | null): void;
export declare function assertFileSize(size: number, limit: number): void;
export declare function validateImageHeadMetadata(contentType: string | undefined, contentLength: number | undefined): {
    contentType: string;
    size: number;
};
