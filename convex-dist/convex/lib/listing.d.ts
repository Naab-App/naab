export type SortOrder = 'asc' | 'desc';
export interface ListMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}
export declare const listMetaValidator: import("convex/values").VObject<{
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}, {
    total: import("convex/values").VFloat64<number, "required">;
    page: import("convex/values").VFloat64<number, "required">;
    limit: import("convex/values").VFloat64<number, "required">;
    totalPages: import("convex/values").VFloat64<number, "required">;
    hasNextPage: import("convex/values").VBoolean<boolean, "required">;
    hasPrevPage: import("convex/values").VBoolean<boolean, "required">;
}, "required", "total" | "page" | "limit" | "totalPages" | "hasNextPage" | "hasPrevPage">;
export interface BackendFilterRule {
    kind: 'rule';
    field: string;
    operator: string;
    value?: unknown;
}
export interface BackendFilterGroup {
    kind: 'group';
    op: 'and' | 'or';
    children: BackendFilterNode[];
}
export type BackendFilterNode = BackendFilterRule | BackendFilterGroup;
export declare function isDefined<T>(value: T): value is NonNullable<T>;
export declare function clampPage(page: number | undefined): number;
export declare function clampLimit(limit: number | undefined, defaultLimit: number, maxLimit?: number): number;
export declare function buildMeta(total: number, page: number, limit: number): ListMeta;
export declare function compareStrings(left: string, right: string, sortOrder: SortOrder): number;
export declare function parseNumber(value: unknown): number | null;
export declare function normalizeString(value: unknown): string | null;
export declare function matchesStringRule(value: string | null | undefined, operator: string, rawExpected: unknown): boolean;
export declare function matchesNumberRule(value: number | null | undefined, operator: string, rawExpected: unknown): boolean;
export declare function matchesBooleanRule(value: boolean | null | undefined, operator: string, rawExpected: unknown): boolean;
export declare function matchesDateRule(value: string | null | undefined, operator: string, rawExpected: unknown): boolean;
export declare function parseFilterNode(filter: string | undefined): BackendFilterNode | null;
export declare function matchesFilterNode<TItem>(item: TItem, node: BackendFilterNode | null, matchesRule: (item: TItem, rule: BackendFilterRule) => boolean): boolean;
