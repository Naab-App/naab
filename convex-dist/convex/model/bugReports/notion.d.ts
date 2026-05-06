import type { Doc, Id } from "../../_generated/dataModel";
export declare const notionSyncStatusValidator: import("convex/values").VUnion<"pending" | "failed" | "syncing" | "synced" | "skipped", [import("convex/values").VLiteral<"pending", "required">, import("convex/values").VLiteral<"syncing", "required">, import("convex/values").VLiteral<"synced", "required">, import("convex/values").VLiteral<"failed", "required">, import("convex/values").VLiteral<"skipped", "required">], "required", never>;
export type NotionSyncStatus = Doc<"bugReports">["notionSyncStatus"];
export interface NotionBugReportsEnv {
    token: string;
    databaseId: string;
    appUrl: string;
    defaultStatus: string;
    defaultPriority: string;
    defaultEnvironment: string;
}
/** Values read from env (credentials only). */
export interface NotionBugReportsEnvRead {
    /** True when Notion token, database id, and `NAAB_PUBLIC_APP_URL` are all set. */
    enabled: boolean;
    token?: string;
    databaseId?: string;
    appUrl?: string;
}
type NotionRichText = {
    type: "text";
    text: {
        content: string;
        link?: {
            url: string;
        } | null;
    };
};
type NotionBlock = {
    object: "block";
    type: "paragraph";
    paragraph: {
        rich_text: NotionRichText[];
    };
} | {
    object: "block";
    type: "divider";
    divider: Record<string, never>;
};
/**
 * Native Notion icon (icon picker → Icons), red — matches the in-app bug glyph.
 * @see https://developers.notion.com/reference/emoji-and-icon#icon
 */
export declare const NOTION_BUG_REPORT_PAGE_ICON: {
    type: "icon";
    icon: {
        name: string;
        color: "red";
    };
};
export interface NotionBugReportPagePayload {
    parent: {
        database_id: string;
    };
    icon: {
        type: "icon";
        icon: {
            name: string;
            color: "gray" | "lightgray" | "brown" | "yellow" | "orange" | "green" | "blue" | "purple" | "pink" | "red";
        };
    };
    properties: Record<string, unknown>;
    children: NotionBlock[];
}
export declare function readNotionBugReportsEnv(): NotionBugReportsEnvRead;
export declare function getRequiredNotionEnv(): NotionBugReportsEnv;
export declare function getInitialNotionSyncStatus(): NotionSyncStatus;
export declare function buildReplayPageUrl(appUrl: string, bugReportId: Id<"bugReports"> | string): string;
export declare function buildNotionBugReportPagePayload(report: Doc<"bugReports">, _clinicName: string, env: NotionBugReportsEnv, qaReviewerNotionUserId?: string | null): NotionBugReportPagePayload;
export declare function buildNotionErrorMessage(error: unknown): string;
export {};
