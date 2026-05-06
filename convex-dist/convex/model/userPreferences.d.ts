export declare const languagePreferenceValidator: import("convex/values").Validator<"en" | "ar" | "system", "required", never>;
export declare const foregroundOverrideValidator: import("convex/values").Validator<"auto" | "dark" | "light", "required", never>;
export declare const unsavedChangesBehaviourValidator: import("convex/values").Validator<"ask" | "discard", "required", never>;
export declare const sidebarPreferenceValidator: import("convex/values").Validator<"open" | "closed" | "remember", "required", never>;
export declare const themeModeValidator: import("convex/values").Validator<"system" | "dark" | "light", "required", never>;
export declare const fontSizeValidator: import("convex/values").Validator<"small" | "medium" | "large", "required", never>;
export declare const calendarViewValidator: import("convex/values").Validator<"range" | "month" | "doctor", "required", never>;
export declare const calendarRangeDaysValidator: import("convex/values").Validator<1 | 2 | 3 | 4 | 5 | 6 | 7, "required", never>;
export declare const calendarTimeZoneModeValidator: import("convex/values").Validator<"manual" | "system", "required", never>;
export declare const tableColumnPreferenceValidator: import("convex/values").VObject<{
    columnId: string;
    visible: boolean;
}, {
    columnId: import("convex/values").VString<string, "required">;
    visible: import("convex/values").VBoolean<boolean, "required">;
}, "required", "columnId" | "visible">;
export declare const tablePreferenceValidator: import("convex/values").VObject<{
    columnOrder: {
        columnId: string;
        visible: boolean;
    }[];
}, {
    columnOrder: import("convex/values").VArray<{
        columnId: string;
        visible: boolean;
    }[], import("convex/values").VObject<{
        columnId: string;
        visible: boolean;
    }, {
        columnId: import("convex/values").VString<string, "required">;
        visible: import("convex/values").VBoolean<boolean, "required">;
    }, "required", "columnId" | "visible">, "required">;
}, "required", "columnOrder">;
export declare const tablePreferencesValidator: import("convex/values").VRecord<Record<string, {
    columnOrder: {
        columnId: string;
        visible: boolean;
    }[];
}>, import("convex/values").VString<string, "required">, import("convex/values").VObject<{
    columnOrder: {
        columnId: string;
        visible: boolean;
    }[];
}, {
    columnOrder: import("convex/values").VArray<{
        columnId: string;
        visible: boolean;
    }[], import("convex/values").VObject<{
        columnId: string;
        visible: boolean;
    }, {
        columnId: import("convex/values").VString<string, "required">;
        visible: import("convex/values").VBoolean<boolean, "required">;
    }, "required", "columnId" | "visible">, "required">;
}, "required", "columnOrder">, "required", string>;
export declare const USER_PREFERENCE_DEFAULTS: {
    readonly appearance: {
        readonly primaryColor: "#2e6acd";
        readonly foregroundOverride: "auto";
        readonly fontSize: "medium";
        readonly theme: "light";
        readonly language: "system";
        readonly starredColors: readonly [];
        readonly sidebar: "open";
        readonly sidebarLastOpen: true;
        readonly hideNumbers: false;
        readonly openCommandPaletteOnType: true;
        readonly reduceMotion: false;
        readonly unsavedChangesBehaviour: "ask";
        readonly calendarZoom: 1;
        readonly useVisits: true;
        readonly alwaysShowNumpad: false;
    };
    readonly calendar: {
        readonly view: "month";
        readonly rangeDays: 1;
        readonly timeZone: "UTC";
        readonly timeZoneMode: "system";
    };
    readonly tablePreferences: {};
};
