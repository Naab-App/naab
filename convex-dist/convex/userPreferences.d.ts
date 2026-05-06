import type { Id } from "./_generated/dataModel";
export declare const getMy: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    id: import("convex/values").GenericId<"userPreferences"> | null;
    userId: Id<"users">;
    appearance: {
        language: "en" | "ar" | "system";
        primaryColor: string;
        foregroundOverride: "auto" | "dark" | "light";
        fontSize: "small" | "medium" | "large";
        theme: "system" | "dark" | "light";
        starredColors: string[] | readonly [];
        sidebar: "open" | "closed" | "remember";
        sidebarLastOpen: boolean;
        hideNumbers: boolean;
        openCommandPaletteOnType: boolean;
        reduceMotion: boolean;
        unsavedChangesBehaviour: "ask" | "discard";
        calendarZoom: number;
        useVisits: boolean;
        alwaysShowNumpad: boolean;
    };
    calendar: {
        view: "range" | "month" | "doctor";
        rangeDays: 1 | 2 | 3 | 4 | 5 | 6 | 7;
        timeZone: string;
        timeZoneMode: "manual" | "system";
    };
    tablePreferences: {};
    createdAt: number | null;
    updatedAt: number | null;
}>>;
export declare const updateMy: import("convex/server").RegisteredMutation<"public", {
    language?: "en" | "ar" | "system" | undefined;
    primaryColor?: string | undefined;
    foregroundOverride?: "auto" | "dark" | "light" | undefined;
    fontSize?: "small" | "medium" | "large" | undefined;
    theme?: "system" | "dark" | "light" | undefined;
    starredColors?: string[] | undefined;
    sidebar?: "open" | "closed" | "remember" | undefined;
    sidebarLastOpen?: boolean | undefined;
    hideNumbers?: boolean | undefined;
    openCommandPaletteOnType?: boolean | undefined;
    reduceMotion?: boolean | undefined;
    unsavedChangesBehaviour?: "ask" | "discard" | undefined;
    calendarZoom?: number | undefined;
    useVisits?: boolean | undefined;
    alwaysShowNumpad?: boolean | undefined;
    calendarView?: "range" | "month" | "doctor" | undefined;
    calendarRangeDays?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined;
    calendarTimeZone?: string | undefined;
    calendarTimeZoneMode?: "manual" | "system" | undefined;
    tablePreferences?: Record<string, {
        columnOrder: {
            columnId: string;
            visible: boolean;
        }[];
    }> | undefined;
}, Promise<{
    id: import("convex/values").GenericId<"userPreferences"> | null;
    userId: Id<"users">;
    appearance: {
        language: "en" | "ar" | "system";
        primaryColor: string;
        foregroundOverride: "auto" | "dark" | "light";
        fontSize: "small" | "medium" | "large";
        theme: "system" | "dark" | "light";
        starredColors: string[] | readonly [];
        sidebar: "open" | "closed" | "remember";
        sidebarLastOpen: boolean;
        hideNumbers: boolean;
        openCommandPaletteOnType: boolean;
        reduceMotion: boolean;
        unsavedChangesBehaviour: "ask" | "discard";
        calendarZoom: number;
        useVisits: boolean;
        alwaysShowNumpad: boolean;
    };
    calendar: {
        view: "range" | "month" | "doctor";
        rangeDays: 1 | 2 | 3 | 4 | 5 | 6 | 7;
        timeZone: string;
        timeZoneMode: "manual" | "system";
    };
    tablePreferences: {};
    createdAt: number | null;
    updatedAt: number | null;
}>>;
