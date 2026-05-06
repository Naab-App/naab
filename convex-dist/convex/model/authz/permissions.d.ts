export declare function hasPermission(permissions: ReadonlySet<string>, permission: string): boolean;
export declare function hasAnyPermission(permissions: ReadonlySet<string>, requiredPermissions: readonly string[]): boolean;
export declare function hasAllPermissions(permissions: ReadonlySet<string>, requiredPermissions: readonly string[]): boolean;
export declare function requirePermission(permissions: ReadonlySet<string>, permission: string): void;
