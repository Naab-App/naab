type NamedSearchResult = {
    id: string;
    name: string;
};
type SearchResults = {
    patients: {
        id: string;
        fullName: string;
        customId: string | null;
    }[];
    staff: {
        id: string;
        role: string;
        user: {
            name: string;
            email: string;
        };
    }[];
    branches: NamedSearchResult[];
    treatments: NamedSearchResult[];
    allergies: NamedSearchResult[];
    stockItems: NamedSearchResult[];
    medicines: NamedSearchResult[];
    exportJobs: NamedSearchResult[];
};
export declare const unifiedEntitySearch: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    limitPerGroup?: number | undefined;
    buckets?: ("branches" | "patients" | "allergies" | "treatments" | "stockItems" | "exportJobs" | "staff" | "medicines")[] | undefined;
    search: string;
}, Promise<SearchResults>>;
export {};
