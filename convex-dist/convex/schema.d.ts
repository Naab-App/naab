declare const _default: import("convex/server").SchemaDefinition<{
    authSessions: import("convex/server").TableDefinition<import("convex/values").VObject<{
        impersonatedByUserId?: import("convex/values").GenericId<"users"> | undefined;
        impersonatedActiveClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
        impersonationStartedAt?: number | undefined;
        userId: import("convex/values").GenericId<"users">;
        expirationTime: number;
    }, {
        userId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        expirationTime: import("convex/values").VFloat64<number, "required">;
        impersonatedByUserId: import("convex/values").VId<import("convex/values").GenericId<"users"> | undefined, "optional">;
        impersonatedActiveClinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics"> | undefined, "optional">;
        impersonationStartedAt: import("convex/values").VFloat64<number | undefined, "optional">;
    }, "required", "userId" | "expirationTime" | "impersonatedByUserId" | "impersonatedActiveClinicId" | "impersonationStartedAt">, {
        userId: ["userId", "_creationTime"];
        by_impersonated_by: ["impersonatedByUserId", "_creationTime"];
    }, {}, {}>;
    users: import("convex/server").TableDefinition<import("convex/values").VObject<{
        name?: string | undefined;
        image?: string | undefined;
        imageStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
        email?: string | undefined;
        emailVerificationTime?: number | undefined;
        phone?: string | undefined;
        phoneVerificationTime?: number | undefined;
        isAnonymous?: boolean | undefined;
        isSuperAdmin?: boolean | undefined;
        firstName?: string | undefined;
        lastName?: string | undefined;
        activeClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
        lastSeenAt?: number | undefined;
        archivedAt?: number | undefined;
        archivedByUserId?: import("convex/values").GenericId<"users"> | undefined;
        archiveReason?: string | undefined;
    }, {
        name: import("convex/values").VString<string | undefined, "optional">;
        image: import("convex/values").VString<string | undefined, "optional">;
        imageStorageId: import("convex/values").VId<import("convex/values").GenericId<"_storage"> | undefined, "optional">;
        email: import("convex/values").VString<string | undefined, "optional">;
        emailVerificationTime: import("convex/values").VFloat64<number | undefined, "optional">;
        phone: import("convex/values").VString<string | undefined, "optional">;
        phoneVerificationTime: import("convex/values").VFloat64<number | undefined, "optional">;
        isAnonymous: import("convex/values").VBoolean<boolean | undefined, "optional">;
        isSuperAdmin: import("convex/values").VBoolean<boolean | undefined, "optional">;
        firstName: import("convex/values").VString<string | undefined, "optional">;
        lastName: import("convex/values").VString<string | undefined, "optional">;
        activeClinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics"> | undefined, "optional">;
        lastSeenAt: import("convex/values").VFloat64<number | undefined, "optional">;
        archivedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        archivedByUserId: import("convex/values").VId<import("convex/values").GenericId<"users"> | undefined, "optional">;
        archiveReason: import("convex/values").VString<string | undefined, "optional">;
    }, "required", "name" | "image" | "imageStorageId" | "email" | "emailVerificationTime" | "phone" | "phoneVerificationTime" | "isAnonymous" | "isSuperAdmin" | "firstName" | "lastName" | "activeClinicId" | "lastSeenAt" | "archivedAt" | "archivedByUserId" | "archiveReason">, {
        email: ["email", "_creationTime"];
        by_archived_at: ["archivedAt", "_creationTime"];
    }, {}, {}>;
    waitlistApplications: import("convex/server").TableDefinition<import("convex/values").VObject<{
        firstName?: string | undefined;
        lastName?: string | undefined;
        email: string;
        createdAt: number;
        updatedAt: number;
    }, {
        email: import("convex/values").VString<string, "required">;
        firstName: import("convex/values").VString<string | undefined, "optional">;
        lastName: import("convex/values").VString<string | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "email" | "firstName" | "lastName" | "createdAt" | "updatedAt">, {
        by_email: ["email", "_creationTime"];
    }, {}, {}>;
    adminImpersonationTickets: import("convex/server").TableDefinition<import("convex/values").VObject<{
        usedAt?: number | undefined;
        createdAt: number;
        ticketHash: string;
        adminUserId: import("convex/values").GenericId<"users">;
        targetUserId: import("convex/values").GenericId<"users">;
        clinicId: import("convex/values").GenericId<"clinics">;
        expiresAt: number;
    }, {
        ticketHash: import("convex/values").VString<string, "required">;
        adminUserId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        targetUserId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        expiresAt: import("convex/values").VFloat64<number, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        usedAt: import("convex/values").VFloat64<number | undefined, "optional">;
    }, "required", "createdAt" | "ticketHash" | "adminUserId" | "targetUserId" | "clinicId" | "expiresAt" | "usedAt">, {
        by_ticket_hash: ["ticketHash", "_creationTime"];
        by_admin: ["adminUserId", "_creationTime"];
    }, {}, {}>;
    userPreferences: import("convex/server").TableDefinition<import("convex/values").VObject<{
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
        userId: import("convex/values").GenericId<"users">;
        createdAt: number;
        updatedAt: number;
    }, {
        userId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        language: import("convex/values").VId<"en" | "ar" | "system" | undefined, "optional"> | import("convex/values").VString<"en" | "ar" | "system" | undefined, "optional"> | import("convex/values").VFloat64<"en" | "ar" | "system" | undefined, "optional"> | import("convex/values").VInt64<"en" | "ar" | "system" | undefined, "optional"> | import("convex/values").VBoolean<"en" | "ar" | "system" | undefined, "optional"> | import("convex/values").VNull<"en" | "ar" | "system" | undefined, "optional"> | import("convex/values").VAny<"en" | "ar" | "system" | undefined, "optional", string> | import("convex/values").VLiteral<"en" | "ar" | "system" | undefined, "optional"> | import("convex/values").VBytes<"en" | "ar" | "system" | undefined, "optional"> | import("convex/values").VObject<"en" | "ar" | "system" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"en" | "ar" | "system" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"en" | "ar" | "system" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"en" | "ar" | "system" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        primaryColor: import("convex/values").VString<string | undefined, "optional">;
        foregroundOverride: import("convex/values").VId<"auto" | "dark" | "light" | undefined, "optional"> | import("convex/values").VString<"auto" | "dark" | "light" | undefined, "optional"> | import("convex/values").VFloat64<"auto" | "dark" | "light" | undefined, "optional"> | import("convex/values").VInt64<"auto" | "dark" | "light" | undefined, "optional"> | import("convex/values").VBoolean<"auto" | "dark" | "light" | undefined, "optional"> | import("convex/values").VNull<"auto" | "dark" | "light" | undefined, "optional"> | import("convex/values").VAny<"auto" | "dark" | "light" | undefined, "optional", string> | import("convex/values").VLiteral<"auto" | "dark" | "light" | undefined, "optional"> | import("convex/values").VBytes<"auto" | "dark" | "light" | undefined, "optional"> | import("convex/values").VObject<"auto" | "dark" | "light" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"auto" | "dark" | "light" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"auto" | "dark" | "light" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"auto" | "dark" | "light" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        fontSize: import("convex/values").VId<"small" | "medium" | "large" | undefined, "optional"> | import("convex/values").VString<"small" | "medium" | "large" | undefined, "optional"> | import("convex/values").VFloat64<"small" | "medium" | "large" | undefined, "optional"> | import("convex/values").VInt64<"small" | "medium" | "large" | undefined, "optional"> | import("convex/values").VBoolean<"small" | "medium" | "large" | undefined, "optional"> | import("convex/values").VNull<"small" | "medium" | "large" | undefined, "optional"> | import("convex/values").VAny<"small" | "medium" | "large" | undefined, "optional", string> | import("convex/values").VLiteral<"small" | "medium" | "large" | undefined, "optional"> | import("convex/values").VBytes<"small" | "medium" | "large" | undefined, "optional"> | import("convex/values").VObject<"small" | "medium" | "large" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"small" | "medium" | "large" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"small" | "medium" | "large" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"small" | "medium" | "large" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        theme: import("convex/values").VId<"system" | "dark" | "light" | undefined, "optional"> | import("convex/values").VString<"system" | "dark" | "light" | undefined, "optional"> | import("convex/values").VFloat64<"system" | "dark" | "light" | undefined, "optional"> | import("convex/values").VInt64<"system" | "dark" | "light" | undefined, "optional"> | import("convex/values").VBoolean<"system" | "dark" | "light" | undefined, "optional"> | import("convex/values").VNull<"system" | "dark" | "light" | undefined, "optional"> | import("convex/values").VAny<"system" | "dark" | "light" | undefined, "optional", string> | import("convex/values").VLiteral<"system" | "dark" | "light" | undefined, "optional"> | import("convex/values").VBytes<"system" | "dark" | "light" | undefined, "optional"> | import("convex/values").VObject<"system" | "dark" | "light" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"system" | "dark" | "light" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"system" | "dark" | "light" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"system" | "dark" | "light" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        starredColors: import("convex/values").VArray<string[] | undefined, import("convex/values").VString<string, "required">, "optional">;
        sidebar: import("convex/values").VId<"open" | "closed" | "remember" | undefined, "optional"> | import("convex/values").VString<"open" | "closed" | "remember" | undefined, "optional"> | import("convex/values").VFloat64<"open" | "closed" | "remember" | undefined, "optional"> | import("convex/values").VInt64<"open" | "closed" | "remember" | undefined, "optional"> | import("convex/values").VBoolean<"open" | "closed" | "remember" | undefined, "optional"> | import("convex/values").VNull<"open" | "closed" | "remember" | undefined, "optional"> | import("convex/values").VAny<"open" | "closed" | "remember" | undefined, "optional", string> | import("convex/values").VLiteral<"open" | "closed" | "remember" | undefined, "optional"> | import("convex/values").VBytes<"open" | "closed" | "remember" | undefined, "optional"> | import("convex/values").VObject<"open" | "closed" | "remember" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"open" | "closed" | "remember" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"open" | "closed" | "remember" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"open" | "closed" | "remember" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        sidebarLastOpen: import("convex/values").VBoolean<boolean | undefined, "optional">;
        hideNumbers: import("convex/values").VBoolean<boolean | undefined, "optional">;
        openCommandPaletteOnType: import("convex/values").VBoolean<boolean | undefined, "optional">;
        reduceMotion: import("convex/values").VBoolean<boolean | undefined, "optional">;
        unsavedChangesBehaviour: import("convex/values").VId<"ask" | "discard" | undefined, "optional"> | import("convex/values").VString<"ask" | "discard" | undefined, "optional"> | import("convex/values").VFloat64<"ask" | "discard" | undefined, "optional"> | import("convex/values").VInt64<"ask" | "discard" | undefined, "optional"> | import("convex/values").VBoolean<"ask" | "discard" | undefined, "optional"> | import("convex/values").VNull<"ask" | "discard" | undefined, "optional"> | import("convex/values").VAny<"ask" | "discard" | undefined, "optional", string> | import("convex/values").VLiteral<"ask" | "discard" | undefined, "optional"> | import("convex/values").VBytes<"ask" | "discard" | undefined, "optional"> | import("convex/values").VObject<"ask" | "discard" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"ask" | "discard" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"ask" | "discard" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"ask" | "discard" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        calendarZoom: import("convex/values").VFloat64<number | undefined, "optional">;
        useVisits: import("convex/values").VBoolean<boolean | undefined, "optional">;
        alwaysShowNumpad: import("convex/values").VBoolean<boolean | undefined, "optional">;
        calendarView: import("convex/values").VId<"range" | "month" | "doctor" | undefined, "optional"> | import("convex/values").VString<"range" | "month" | "doctor" | undefined, "optional"> | import("convex/values").VFloat64<"range" | "month" | "doctor" | undefined, "optional"> | import("convex/values").VInt64<"range" | "month" | "doctor" | undefined, "optional"> | import("convex/values").VBoolean<"range" | "month" | "doctor" | undefined, "optional"> | import("convex/values").VNull<"range" | "month" | "doctor" | undefined, "optional"> | import("convex/values").VAny<"range" | "month" | "doctor" | undefined, "optional", string> | import("convex/values").VLiteral<"range" | "month" | "doctor" | undefined, "optional"> | import("convex/values").VBytes<"range" | "month" | "doctor" | undefined, "optional"> | import("convex/values").VObject<"range" | "month" | "doctor" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"range" | "month" | "doctor" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"range" | "month" | "doctor" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"range" | "month" | "doctor" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        calendarRangeDays: import("convex/values").VId<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, "optional"> | import("convex/values").VString<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, "optional"> | import("convex/values").VFloat64<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, "optional"> | import("convex/values").VInt64<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, "optional"> | import("convex/values").VBoolean<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, "optional"> | import("convex/values").VNull<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, "optional"> | import("convex/values").VAny<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, "optional", string> | import("convex/values").VLiteral<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, "optional"> | import("convex/values").VBytes<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, "optional"> | import("convex/values").VObject<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<1 | 2 | 3 | 4 | 5 | 6 | 7 | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        calendarTimeZone: import("convex/values").VString<string | undefined, "optional">;
        calendarTimeZoneMode: import("convex/values").VId<"manual" | "system" | undefined, "optional"> | import("convex/values").VString<"manual" | "system" | undefined, "optional"> | import("convex/values").VFloat64<"manual" | "system" | undefined, "optional"> | import("convex/values").VInt64<"manual" | "system" | undefined, "optional"> | import("convex/values").VBoolean<"manual" | "system" | undefined, "optional"> | import("convex/values").VNull<"manual" | "system" | undefined, "optional"> | import("convex/values").VAny<"manual" | "system" | undefined, "optional", string> | import("convex/values").VLiteral<"manual" | "system" | undefined, "optional"> | import("convex/values").VBytes<"manual" | "system" | undefined, "optional"> | import("convex/values").VObject<"manual" | "system" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"manual" | "system" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"manual" | "system" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"manual" | "system" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        tablePreferences: import("convex/values").VRecord<Record<string, {
            columnOrder: {
                columnId: string;
                visible: boolean;
            }[];
        }> | undefined, import("convex/values").VString<string, "required">, import("convex/values").VObject<{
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
        }, "required", "columnOrder">, "optional", string>;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "userId" | "createdAt" | "updatedAt" | "language" | "primaryColor" | "foregroundOverride" | "fontSize" | "theme" | "starredColors" | "sidebar" | "sidebarLastOpen" | "hideNumbers" | "openCommandPaletteOnType" | "reduceMotion" | "unsavedChangesBehaviour" | "calendarZoom" | "useVisits" | "alwaysShowNumpad" | "calendarView" | "calendarRangeDays" | "calendarTimeZone" | "calendarTimeZoneMode" | "tablePreferences" | `language.${string}` | `foregroundOverride.${string}` | `fontSize.${string}` | `theme.${string}` | `sidebar.${string}` | `unsavedChangesBehaviour.${string}` | `calendarView.${string}` | `calendarRangeDays.${string}` | `calendarTimeZoneMode.${string}` | `tablePreferences.${string}`>, {
        by_user: ["userId", "_creationTime"];
    }, {}, {}>;
    clinics: import("convex/server").TableDefinition<import("convex/values").VObject<{
        logo?: string | undefined;
        logoStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
        nextInvoiceNumber?: number | undefined;
        name: string;
        createdAt: number;
        updatedAt: number;
        slug: string;
        currency: string;
        ownerId: import("convex/values").GenericId<"users">;
    }, {
        name: import("convex/values").VString<string, "required">;
        slug: import("convex/values").VString<string, "required">;
        logo: import("convex/values").VString<string | undefined, "optional">;
        logoStorageId: import("convex/values").VId<import("convex/values").GenericId<"_storage"> | undefined, "optional">;
        currency: import("convex/values").VString<string, "required">;
        ownerId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        nextInvoiceNumber: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "name" | "createdAt" | "updatedAt" | "slug" | "logo" | "logoStorageId" | "currency" | "ownerId" | "nextInvoiceNumber">, {
        by_slug: ["slug", "_creationTime"];
        by_owner: ["ownerId", "_creationTime"];
    }, {}, {}>;
    branches: import("convex/server").TableDefinition<import("convex/values").VObject<{
        email?: string | undefined;
        phone?: string | undefined;
        publicId?: string | undefined;
        address?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        postalCode?: string | undefined;
        country?: string | undefined;
        deletedAt?: number | undefined;
        name: string;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        code: string;
        isMain: boolean;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        publicId: import("convex/values").VString<string | undefined, "optional">;
        name: import("convex/values").VString<string, "required">;
        code: import("convex/values").VString<string, "required">;
        phone: import("convex/values").VString<string | undefined, "optional">;
        email: import("convex/values").VString<string | undefined, "optional">;
        address: import("convex/values").VString<string | undefined, "optional">;
        city: import("convex/values").VString<string | undefined, "optional">;
        state: import("convex/values").VString<string | undefined, "optional">;
        postalCode: import("convex/values").VString<string | undefined, "optional">;
        country: import("convex/values").VString<string | undefined, "optional">;
        isMain: import("convex/values").VBoolean<boolean, "required">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "name" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "publicId" | "code" | "address" | "city" | "state" | "postalCode" | "country" | "isMain" | "deletedAt">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_public_id: ["publicId", "_creationTime"];
        by_clinic_code: ["clinicId", "code", "_creationTime"];
        by_clinic_name: ["clinicId", "name", "_creationTime"];
    }, {}, {}>;
    clinicMembers: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        status?: "active" | "pending" | undefined;
        invitedBy?: import("convex/values").GenericId<"users"> | undefined;
        invitedAt?: number | undefined;
        acceptedAt?: number | undefined;
        userId: import("convex/values").GenericId<"users">;
        clinicId: import("convex/values").GenericId<"clinics">;
        roleId: import("convex/values").GenericId<"roles">;
        joinedAt: number;
    }, {
        userId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        roleId: import("convex/values").VId<import("convex/values").GenericId<"roles">, "required">;
        status: import("convex/values").VUnion<"active" | "pending" | undefined, [import("convex/values").VLiteral<"pending", "required">, import("convex/values").VLiteral<"active", "required">], "optional", never>;
        invitedBy: import("convex/values").VId<import("convex/values").GenericId<"users"> | undefined, "optional">;
        invitedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        acceptedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        joinedAt: import("convex/values").VFloat64<number, "required">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
    }, "required", "userId" | "clinicId" | "deletedAt" | "roleId" | "status" | "invitedBy" | "invitedAt" | "acceptedAt" | "joinedAt">, {
        by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
        by_clinic: ["clinicId", "_creationTime"];
        by_user: ["userId", "_creationTime"];
    }, {}, {}>;
    permissions: import("convex/server").TableDefinition<import("convex/values").VObject<{
        description?: string | undefined;
        name: string;
        resource: string;
        action: string;
    }, {
        name: import("convex/values").VString<string, "required">;
        resource: import("convex/values").VString<string, "required">;
        action: import("convex/values").VString<string, "required">;
        description: import("convex/values").VString<string | undefined, "optional">;
    }, "required", "name" | "resource" | "action" | "description">, {
        by_name: ["name", "_creationTime"];
    }, {}, {}>;
    roles: import("convex/server").TableDefinition<import("convex/values").VObject<{
        description?: string | undefined;
        name: string;
        clinicId: import("convex/values").GenericId<"clinics"> | null;
        isSystem: boolean;
    }, {
        name: import("convex/values").VString<string, "required">;
        description: import("convex/values").VString<string | undefined, "optional">;
        clinicId: import("convex/values").VUnion<import("convex/values").GenericId<"clinics"> | null, [import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">, import("convex/values").VNull<null, "required">], "required", never>;
        isSystem: import("convex/values").VBoolean<boolean, "required">;
    }, "required", "name" | "clinicId" | "description" | "isSystem">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_name_and_clinic: ["name", "clinicId", "_creationTime"];
    }, {}, {}>;
    rolePermissions: import("convex/server").TableDefinition<import("convex/values").VObject<{
        roleId: import("convex/values").GenericId<"roles">;
        permissionId: import("convex/values").GenericId<"permissions">;
    }, {
        roleId: import("convex/values").VId<import("convex/values").GenericId<"roles">, "required">;
        permissionId: import("convex/values").VId<import("convex/values").GenericId<"permissions">, "required">;
    }, "required", "roleId" | "permissionId">, {
        by_role: ["roleId", "_creationTime"];
        by_role_and_permission: ["roleId", "permissionId", "_creationTime"];
    }, {}, {}>;
    memberPermissionOverrides: import("convex/server").TableDefinition<import("convex/values").VObject<{
        permissionId: import("convex/values").GenericId<"permissions">;
        memberId: import("convex/values").GenericId<"clinicMembers">;
        effect: "grant" | "revoke";
    }, {
        memberId: import("convex/values").VId<import("convex/values").GenericId<"clinicMembers">, "required">;
        permissionId: import("convex/values").VId<import("convex/values").GenericId<"permissions">, "required">;
        effect: import("convex/values").VUnion<"grant" | "revoke", [import("convex/values").VLiteral<"grant", "required">, import("convex/values").VLiteral<"revoke", "required">], "required", never>;
    }, "required", "permissionId" | "memberId" | "effect">, {
        by_member: ["memberId", "_creationTime"];
        by_member_and_permission: ["memberId", "permissionId", "_creationTime"];
    }, {}, {}>;
    dentists: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        licenseNumber?: string | undefined;
        specialization?: string | undefined;
        createdAt: number;
        updatedAt: number;
        memberId: import("convex/values").GenericId<"clinicMembers">;
        color: string;
        commissionRate: number;
    }, {
        memberId: import("convex/values").VId<import("convex/values").GenericId<"clinicMembers">, "required">;
        licenseNumber: import("convex/values").VString<string | undefined, "optional">;
        specialization: import("convex/values").VString<string | undefined, "optional">;
        color: import("convex/values").VString<string, "required">;
        commissionRate: import("convex/values").VFloat64<number, "required">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "deletedAt" | "memberId" | "licenseNumber" | "specialization" | "color" | "commissionRate">, {
        by_member: ["memberId", "_creationTime"];
    }, {}, {}>;
    invitations: import("convex/server").TableDefinition<import("convex/values").VObject<{
        email: string;
        createdAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        expiresAt: number;
        roleId: import("convex/values").GenericId<"roles">;
        status: "pending" | "accepted" | "declined" | "expired" | "revoked";
        inviterId: import("convex/values").GenericId<"users">;
        tokenHash: string;
    }, {
        email: import("convex/values").VString<string, "required">;
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        roleId: import("convex/values").VId<import("convex/values").GenericId<"roles">, "required">;
        inviterId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        status: import("convex/values").VUnion<"pending" | "accepted" | "declined" | "expired" | "revoked", [import("convex/values").VLiteral<"pending", "required">, import("convex/values").VLiteral<"accepted", "required">, import("convex/values").VLiteral<"declined", "required">, import("convex/values").VLiteral<"expired", "required">, import("convex/values").VLiteral<"revoked", "required">], "required", never>;
        expiresAt: import("convex/values").VFloat64<number, "required">;
        tokenHash: import("convex/values").VString<string, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "email" | "createdAt" | "clinicId" | "expiresAt" | "roleId" | "status" | "inviterId" | "tokenHash">, {
        by_clinic_and_status: ["clinicId", "status", "_creationTime"];
        by_email: ["email", "_creationTime"];
        by_token: ["tokenHash", "_creationTime"];
    }, {}, {}>;
    clinicSubscriptions: import("convex/server").TableDefinition<import("convex/values").VObject<{
        stripeSubscriptionId?: string | undefined;
        trialStartedAt?: number | undefined;
        trialEndsAt?: number | undefined;
        periodEndsAt?: number | undefined;
        gracePeriodEndsAt?: number | undefined;
        transitionKind?: "trial_expiry" | "period_end" | undefined;
        scheduledTransitionId?: string | undefined;
        lastTransitionAt?: number | undefined;
        deactivatedAt?: number | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        status: "active" | "trialing" | "past_due" | "canceled" | "incomplete" | "incomplete_expired" | "unpaid" | "paused";
        plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
        source: "system_trial" | "owner_trial" | "manual" | "stripe" | "admin";
        version: number;
        cancelAtPeriodEnd: boolean;
        trialConsumedPlans: ("STARTER" | "PROFESSIONAL" | "ENTERPRISE")[];
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        plan: import("convex/values").Validator<"STARTER" | "PROFESSIONAL" | "ENTERPRISE", "required", never>;
        status: import("convex/values").Validator<"active" | "trialing" | "past_due" | "canceled" | "incomplete" | "incomplete_expired" | "unpaid" | "paused", "required", never>;
        source: import("convex/values").Validator<"system_trial" | "owner_trial" | "manual" | "stripe" | "admin", "required", never>;
        version: import("convex/values").VFloat64<number, "required">;
        cancelAtPeriodEnd: import("convex/values").VBoolean<boolean, "required">;
        stripeSubscriptionId: import("convex/values").VString<string | undefined, "optional">;
        trialStartedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        trialEndsAt: import("convex/values").VFloat64<number | undefined, "optional">;
        periodEndsAt: import("convex/values").VFloat64<number | undefined, "optional">;
        gracePeriodEndsAt: import("convex/values").VFloat64<number | undefined, "optional">;
        transitionKind: import("convex/values").VId<"trial_expiry" | "period_end" | undefined, "optional"> | import("convex/values").VString<"trial_expiry" | "period_end" | undefined, "optional"> | import("convex/values").VFloat64<"trial_expiry" | "period_end" | undefined, "optional"> | import("convex/values").VInt64<"trial_expiry" | "period_end" | undefined, "optional"> | import("convex/values").VBoolean<"trial_expiry" | "period_end" | undefined, "optional"> | import("convex/values").VNull<"trial_expiry" | "period_end" | undefined, "optional"> | import("convex/values").VAny<"trial_expiry" | "period_end" | undefined, "optional", string> | import("convex/values").VLiteral<"trial_expiry" | "period_end" | undefined, "optional"> | import("convex/values").VBytes<"trial_expiry" | "period_end" | undefined, "optional"> | import("convex/values").VObject<"trial_expiry" | "period_end" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"trial_expiry" | "period_end" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"trial_expiry" | "period_end" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"trial_expiry" | "period_end" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        scheduledTransitionId: import("convex/values").VString<string | undefined, "optional">;
        trialConsumedPlans: import("convex/values").VArray<("STARTER" | "PROFESSIONAL" | "ENTERPRISE")[], import("convex/values").Validator<"STARTER" | "PROFESSIONAL" | "ENTERPRISE", "required", never>, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
        lastTransitionAt: import("convex/values").VFloat64<number | undefined, "optional">;
        deactivatedAt: import("convex/values").VFloat64<number | undefined, "optional">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "status" | "plan" | "source" | "version" | "cancelAtPeriodEnd" | "stripeSubscriptionId" | "trialStartedAt" | "trialEndsAt" | "periodEndsAt" | "gracePeriodEndsAt" | "transitionKind" | "scheduledTransitionId" | "trialConsumedPlans" | "lastTransitionAt" | "deactivatedAt" | `status.${string}` | `plan.${string}` | `source.${string}` | `transitionKind.${string}`>, {
        by_clinic: ["clinicId", "_creationTime"];
    }, {}, {}>;
    accountTrials: import("convex/server").TableDefinition<import("convex/values").VObject<{
        userId: import("convex/values").GenericId<"users">;
        createdAt: number;
        updatedAt: number;
        plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
        source: "system_trial" | "owner_trial" | "manual" | "stripe" | "admin";
        startedAt: number;
        endsAt: number;
    }, {
        userId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        plan: import("convex/values").Validator<"STARTER" | "PROFESSIONAL" | "ENTERPRISE", "required", never>;
        source: import("convex/values").Validator<"system_trial" | "owner_trial" | "manual" | "stripe" | "admin", "required", never>;
        startedAt: import("convex/values").VFloat64<number, "required">;
        endsAt: import("convex/values").VFloat64<number, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "userId" | "createdAt" | "updatedAt" | "plan" | "source" | `plan.${string}` | `source.${string}` | "startedAt" | "endsAt">, {
        by_user: ["userId", "_creationTime"];
    }, {}, {}>;
    notifications: import("convex/server").TableDefinition<import("convex/values").VObject<{
        metadata?: any;
        type: string;
        userId: import("convex/values").GenericId<"users">;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics"> | null;
        actorUserId: import("convex/values").GenericId<"users"> | null;
        title: string;
        body: string | null;
        actionUrl: string | null;
        entityType: string | null;
        entityId: string | null;
        groupKey: string | null;
        isRead: boolean;
        readAt: number | null;
    }, {
        userId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        clinicId: import("convex/values").VUnion<import("convex/values").GenericId<"clinics"> | null, [import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">, import("convex/values").VNull<null, "required">], "required", never>;
        actorUserId: import("convex/values").VUnion<import("convex/values").GenericId<"users"> | null, [import("convex/values").VId<import("convex/values").GenericId<"users">, "required">, import("convex/values").VNull<null, "required">], "required", never>;
        type: import("convex/values").VString<string, "required">;
        title: import("convex/values").VString<string, "required">;
        body: import("convex/values").VUnion<string | null, [import("convex/values").VString<string, "required">, import("convex/values").VNull<null, "required">], "required", never>;
        actionUrl: import("convex/values").VUnion<string | null, [import("convex/values").VString<string, "required">, import("convex/values").VNull<null, "required">], "required", never>;
        entityType: import("convex/values").VUnion<string | null, [import("convex/values").VString<string, "required">, import("convex/values").VNull<null, "required">], "required", never>;
        entityId: import("convex/values").VUnion<string | null, [import("convex/values").VString<string, "required">, import("convex/values").VNull<null, "required">], "required", never>;
        metadata: import("convex/values").VAny<any, "optional", string>;
        groupKey: import("convex/values").VUnion<string | null, [import("convex/values").VString<string, "required">, import("convex/values").VNull<null, "required">], "required", never>;
        isRead: import("convex/values").VBoolean<boolean, "required">;
        readAt: import("convex/values").VUnion<number | null, [import("convex/values").VFloat64<number, "required">, import("convex/values").VNull<null, "required">], "required", never>;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "type" | "userId" | "createdAt" | "updatedAt" | "clinicId" | "actorUserId" | "title" | "body" | "actionUrl" | "entityType" | "entityId" | "metadata" | "groupKey" | "isRead" | "readAt" | `metadata.${string}`>, {
        by_user_and_created_at: ["userId", "createdAt", "_creationTime"];
        by_user_and_updated_at: ["userId", "updatedAt", "_creationTime"];
        by_user_and_is_read_and_created_at: ["userId", "isRead", "createdAt", "_creationTime"];
        by_user_and_is_read_and_updated_at: ["userId", "isRead", "updatedAt", "_creationTime"];
        by_user_and_group_key_and_updated_at: ["userId", "groupKey", "updatedAt", "_creationTime"];
        by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
    }, {}, {}>;
    families: import("convex/server").TableDefinition<import("convex/values").VObject<{
        name?: string | undefined;
        deletedAt?: number | undefined;
        color?: string | undefined;
        headPatientId?: import("convex/values").GenericId<"patients"> | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        name: import("convex/values").VString<string | undefined, "optional">;
        headPatientId: import("convex/values").VId<import("convex/values").GenericId<"patients"> | undefined, "optional">;
        color: import("convex/values").VString<string | undefined, "optional">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "color" | "headPatientId">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_clinic_head: ["clinicId", "headPatientId", "_creationTime"];
    }, {}, {}>;
    patients: import("convex/server").TableDefinition<import("convex/values").VObject<{
        userId?: import("convex/values").GenericId<"users"> | undefined;
        email?: string | undefined;
        phone?: string | undefined;
        address?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        postalCode?: string | undefined;
        country?: string | undefined;
        deletedAt?: number | undefined;
        familyId?: import("convex/values").GenericId<"families"> | undefined;
        customId?: string | undefined;
        dateOfBirth?: string | undefined;
        gender?: "male" | "female" | "other" | undefined;
        isChild?: boolean | undefined;
        photoUrl?: string | undefined;
        photoStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
        notes?: string | undefined;
        primaryDentistId?: import("convex/values").GenericId<"dentists"> | undefined;
        createdByUserId?: import("convex/values").GenericId<"users"> | undefined;
        lastVisitAt?: number | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        fullName: string;
        linkCode: string;
        linkToken: string;
        balance: number;
        totalInvoiced: number;
        totalPaid: number;
        totalUnpaid: number;
        visitCount: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        familyId: import("convex/values").VId<import("convex/values").GenericId<"families"> | undefined, "optional">;
        customId: import("convex/values").VString<string | undefined, "optional">;
        fullName: import("convex/values").VString<string, "required">;
        phone: import("convex/values").VString<string | undefined, "optional">;
        email: import("convex/values").VString<string | undefined, "optional">;
        dateOfBirth: import("convex/values").VString<string | undefined, "optional">;
        gender: import("convex/values").VId<"male" | "female" | "other" | undefined, "optional"> | import("convex/values").VString<"male" | "female" | "other" | undefined, "optional"> | import("convex/values").VFloat64<"male" | "female" | "other" | undefined, "optional"> | import("convex/values").VInt64<"male" | "female" | "other" | undefined, "optional"> | import("convex/values").VBoolean<"male" | "female" | "other" | undefined, "optional"> | import("convex/values").VNull<"male" | "female" | "other" | undefined, "optional"> | import("convex/values").VAny<"male" | "female" | "other" | undefined, "optional", string> | import("convex/values").VLiteral<"male" | "female" | "other" | undefined, "optional"> | import("convex/values").VBytes<"male" | "female" | "other" | undefined, "optional"> | import("convex/values").VObject<"male" | "female" | "other" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"male" | "female" | "other" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"male" | "female" | "other" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"male" | "female" | "other" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        isChild: import("convex/values").VBoolean<boolean | undefined, "optional">;
        address: import("convex/values").VString<string | undefined, "optional">;
        city: import("convex/values").VString<string | undefined, "optional">;
        state: import("convex/values").VString<string | undefined, "optional">;
        postalCode: import("convex/values").VString<string | undefined, "optional">;
        country: import("convex/values").VString<string | undefined, "optional">;
        photoUrl: import("convex/values").VString<string | undefined, "optional">;
        photoStorageId: import("convex/values").VId<import("convex/values").GenericId<"_storage"> | undefined, "optional">;
        notes: import("convex/values").VString<string | undefined, "optional">;
        primaryDentistId: import("convex/values").VId<import("convex/values").GenericId<"dentists"> | undefined, "optional">;
        userId: import("convex/values").VId<import("convex/values").GenericId<"users"> | undefined, "optional">;
        createdByUserId: import("convex/values").VId<import("convex/values").GenericId<"users"> | undefined, "optional">;
        linkCode: import("convex/values").VString<string, "required">;
        linkToken: import("convex/values").VString<string, "required">;
        balance: import("convex/values").VFloat64<number, "required">;
        totalInvoiced: import("convex/values").VFloat64<number, "required">;
        totalPaid: import("convex/values").VFloat64<number, "required">;
        totalUnpaid: import("convex/values").VFloat64<number, "required">;
        visitCount: import("convex/values").VFloat64<number, "required">;
        lastVisitAt: import("convex/values").VFloat64<number | undefined, "optional">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "userId" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "address" | "city" | "state" | "postalCode" | "country" | "deletedAt" | "familyId" | "customId" | "fullName" | "dateOfBirth" | "gender" | "isChild" | "photoUrl" | "photoStorageId" | "notes" | "primaryDentistId" | "createdByUserId" | "linkCode" | "linkToken" | "balance" | "totalInvoiced" | "totalPaid" | "totalUnpaid" | "visitCount" | "lastVisitAt" | `gender.${string}`>, {
        by_clinic: ["clinicId", "_creationTime"];
        by_family: ["familyId", "_creationTime"];
        by_clinic_phone: ["clinicId", "phone", "_creationTime"];
        by_clinic_custom_id: ["clinicId", "customId", "_creationTime"];
        by_clinic_primary_dentist: ["clinicId", "primaryDentistId", "_creationTime"];
        by_clinic_created_by: ["clinicId", "createdByUserId", "_creationTime"];
        by_link_code: ["linkCode", "_creationTime"];
        by_link_token: ["linkToken", "_creationTime"];
        by_user_id: ["userId", "_creationTime"];
    }, {
        search_full_name: {
            searchField: "fullName";
            filterFields: "clinicId" | "deletedAt";
        };
    }, {}>;
    allergies: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        description?: string | undefined;
        dangerLevel?: "danger" | "normal" | undefined;
        name: string;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        name: import("convex/values").VString<string, "required">;
        description: import("convex/values").VString<string | undefined, "optional">;
        dangerLevel: import("convex/values").VId<"danger" | "normal" | undefined, "optional"> | import("convex/values").VString<"danger" | "normal" | undefined, "optional"> | import("convex/values").VFloat64<"danger" | "normal" | undefined, "optional"> | import("convex/values").VInt64<"danger" | "normal" | undefined, "optional"> | import("convex/values").VBoolean<"danger" | "normal" | undefined, "optional"> | import("convex/values").VNull<"danger" | "normal" | undefined, "optional"> | import("convex/values").VAny<"danger" | "normal" | undefined, "optional", string> | import("convex/values").VLiteral<"danger" | "normal" | undefined, "optional"> | import("convex/values").VBytes<"danger" | "normal" | undefined, "optional"> | import("convex/values").VObject<"danger" | "normal" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"danger" | "normal" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"danger" | "normal" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"danger" | "normal" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "dangerLevel" | `dangerLevel.${string}`>, {
        by_clinic: ["clinicId", "_creationTime"];
        by_clinic_name: ["clinicId", "name", "_creationTime"];
    }, {}, {}>;
    patientAllergies: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        notes?: string | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        patientId: import("convex/values").GenericId<"patients">;
        allergyId: import("convex/values").GenericId<"allergies">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        patientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        allergyId: import("convex/values").VId<import("convex/values").GenericId<"allergies">, "required">;
        notes: import("convex/values").VString<string | undefined, "optional">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "allergyId">, {
        by_patient: ["patientId", "_creationTime"];
        by_patient_and_allergy: ["patientId", "allergyId", "_creationTime"];
    }, {}, {}>;
    patientAttachments: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        notes?: string | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        patientId: import("convex/values").GenericId<"patients">;
        storageId: import("convex/values").GenericId<"_storage">;
        fileName: string;
        mimeType: string;
        sizeBytes: number;
        uploadedBy: import("convex/values").GenericId<"users">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        patientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        storageId: import("convex/values").VId<import("convex/values").GenericId<"_storage">, "required">;
        fileName: import("convex/values").VString<string, "required">;
        mimeType: import("convex/values").VString<string, "required">;
        sizeBytes: import("convex/values").VFloat64<number, "required">;
        notes: import("convex/values").VString<string | undefined, "optional">;
        uploadedBy: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "storageId" | "fileName" | "mimeType" | "sizeBytes" | "uploadedBy">, {
        by_patient: ["patientId", "_creationTime"];
        by_clinic: ["clinicId", "_creationTime"];
    }, {}, {}>;
    treatments: import("convex/server").TableDefinition<import("convex/values").VObject<{
        code?: string | undefined;
        deletedAt?: number | undefined;
        description?: string | undefined;
        color?: string | undefined;
        sortOrder?: number | undefined;
        name: string;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        price: number;
        isActive: boolean;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        name: import("convex/values").VString<string, "required">;
        code: import("convex/values").VString<string | undefined, "optional">;
        description: import("convex/values").VString<string | undefined, "optional">;
        price: import("convex/values").VFloat64<number, "required">;
        color: import("convex/values").VString<string | undefined, "optional">;
        sortOrder: import("convex/values").VFloat64<number | undefined, "optional">;
        isActive: import("convex/values").VBoolean<boolean, "required">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "name" | "createdAt" | "updatedAt" | "clinicId" | "code" | "deletedAt" | "description" | "color" | "price" | "sortOrder" | "isActive">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_clinic_name: ["clinicId", "name", "_creationTime"];
        by_clinic_code: ["clinicId", "code", "_creationTime"];
    }, {}, {}>;
    treatmentPlans: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        title?: string | undefined;
        notes?: string | undefined;
        cancelledAt?: number | undefined;
        cancellationReason?: string | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        status: "draft" | "active" | "cancelled";
        patientId: import("convex/values").GenericId<"patients">;
        dentistId: import("convex/values").GenericId<"dentists">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        patientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        dentistId: import("convex/values").VId<import("convex/values").GenericId<"dentists">, "required">;
        title: import("convex/values").VString<string | undefined, "optional">;
        notes: import("convex/values").VString<string | undefined, "optional">;
        status: import("convex/values").Validator<"draft" | "active" | "cancelled", "required", never>;
        cancelledAt: import("convex/values").VFloat64<number | undefined, "optional">;
        cancellationReason: import("convex/values").VString<string | undefined, "optional">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_patient: ["patientId", "_creationTime"];
        by_dentist: ["dentistId", "_creationTime"];
        by_patient_and_status: ["patientId", "status", "_creationTime"];
    }, {}, {}>;
    visits: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        title?: string | undefined;
        notes?: string | undefined;
        cancelledAt?: number | undefined;
        cancellationReason?: string | undefined;
        treatmentPlanId?: import("convex/values").GenericId<"treatmentPlans"> | undefined;
        dentition?: "adult" | "child" | undefined;
        scheduledAt?: number | undefined;
        endTime?: number | undefined;
        patientArrivedAt?: number | undefined;
        completedAt?: number | undefined;
        noShowAt?: number | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        status: "cancelled" | "scheduled" | "completed" | "no_show";
        patientId: import("convex/values").GenericId<"patients">;
        dentistId: import("convex/values").GenericId<"dentists">;
        branchId: import("convex/values").GenericId<"branches">;
        totalPrice: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        patientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        dentistId: import("convex/values").VId<import("convex/values").GenericId<"dentists">, "required">;
        branchId: import("convex/values").VId<import("convex/values").GenericId<"branches">, "required">;
        treatmentPlanId: import("convex/values").VId<import("convex/values").GenericId<"treatmentPlans"> | undefined, "optional">;
        title: import("convex/values").VString<string | undefined, "optional">;
        notes: import("convex/values").VString<string | undefined, "optional">;
        status: import("convex/values").Validator<"cancelled" | "scheduled" | "completed" | "no_show", "required", never>;
        dentition: import("convex/values").VId<"adult" | "child" | undefined, "optional"> | import("convex/values").VString<"adult" | "child" | undefined, "optional"> | import("convex/values").VFloat64<"adult" | "child" | undefined, "optional"> | import("convex/values").VInt64<"adult" | "child" | undefined, "optional"> | import("convex/values").VBoolean<"adult" | "child" | undefined, "optional"> | import("convex/values").VNull<"adult" | "child" | undefined, "optional"> | import("convex/values").VAny<"adult" | "child" | undefined, "optional", string> | import("convex/values").VLiteral<"adult" | "child" | undefined, "optional"> | import("convex/values").VBytes<"adult" | "child" | undefined, "optional"> | import("convex/values").VObject<"adult" | "child" | undefined, Record<string, import("convex/values").Validator<any, import("convex/values").OptionalProperty, any>>, "optional", never> | import("convex/values").VArray<"adult" | "child" | undefined, import("convex/values").Validator<any, "required", any>, "optional"> | import("convex/values").VRecord<"adult" | "child" | undefined, import("convex/values").Validator<string, "required", any>, import("convex/values").Validator<any, "required", any>, "optional", never> | import("convex/values").VUnion<"adult" | "child" | undefined, import("convex/values").Validator<any, "required", any>[], "optional", never>;
        scheduledAt: import("convex/values").VFloat64<number | undefined, "optional">;
        endTime: import("convex/values").VFloat64<number | undefined, "optional">;
        patientArrivedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        completedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        cancelledAt: import("convex/values").VFloat64<number | undefined, "optional">;
        noShowAt: import("convex/values").VFloat64<number | undefined, "optional">;
        cancellationReason: import("convex/values").VString<string | undefined, "optional">;
        totalPrice: import("convex/values").VFloat64<number, "required">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "branchId" | "treatmentPlanId" | "dentition" | "scheduledAt" | "endTime" | "patientArrivedAt" | "completedAt" | "noShowAt" | "totalPrice" | `dentition.${string}`>, {
        by_clinic: ["clinicId", "_creationTime"];
        by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
        by_patient: ["patientId", "_creationTime"];
        by_patient_created_at: ["patientId", "createdAt", "_creationTime"];
        by_dentist: ["dentistId", "_creationTime"];
        by_dentist_scheduled_at: ["dentistId", "scheduledAt", "_creationTime"];
        by_clinic_dentist_status: ["clinicId", "dentistId", "status", "_creationTime"];
        by_treatment_plan: ["treatmentPlanId", "_creationTime"];
        by_branch: ["branchId", "_creationTime"];
    }, {}, {}>;
    visitToothTreatments: import("convex/server").TableDefinition<import("convex/values").VObject<{
        priceOverride?: number | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        visitId: import("convex/values").GenericId<"visits">;
        treatmentId: import("convex/values").GenericId<"treatments">;
        toothNumber: number;
        catalogPrice: number;
        effectivePrice: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        visitId: import("convex/values").VId<import("convex/values").GenericId<"visits">, "required">;
        treatmentId: import("convex/values").VId<import("convex/values").GenericId<"treatments">, "required">;
        toothNumber: import("convex/values").VFloat64<number, "required">;
        catalogPrice: import("convex/values").VFloat64<number, "required">;
        priceOverride: import("convex/values").VFloat64<number | undefined, "optional">;
        effectivePrice: import("convex/values").VFloat64<number, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "visitId" | "treatmentId" | "toothNumber" | "catalogPrice" | "priceOverride" | "effectivePrice">, {
        by_visit: ["visitId", "_creationTime"];
        by_visit_tooth_treatment: ["visitId", "toothNumber", "treatmentId", "_creationTime"];
    }, {}, {}>;
    visitStockItems: import("convex/server").TableDefinition<import("convex/values").VObject<{
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        visitId: import("convex/values").GenericId<"visits">;
        stockItemId: import("convex/values").GenericId<"stockItems">;
        quantity: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        visitId: import("convex/values").VId<import("convex/values").GenericId<"visits">, "required">;
        stockItemId: import("convex/values").VId<import("convex/values").GenericId<"stockItems">, "required">;
        quantity: import("convex/values").VFloat64<number, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "visitId" | "stockItemId" | "quantity">, {
        by_visit: ["visitId", "_creationTime"];
        by_visit_and_stock_item: ["visitId", "stockItemId", "_creationTime"];
    }, {}, {}>;
    stockItems: import("convex/server").TableDefinition<import("convex/values").VObject<{
        imageStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
        deletedAt?: number | undefined;
        description?: string | undefined;
        unit?: string | undefined;
        lowStockThreshold?: number | undefined;
        assetValue?: number | undefined;
        name: string;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        isActive: boolean;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        name: import("convex/values").VString<string, "required">;
        unit: import("convex/values").VString<string | undefined, "optional">;
        description: import("convex/values").VString<string | undefined, "optional">;
        imageStorageId: import("convex/values").VId<import("convex/values").GenericId<"_storage"> | undefined, "optional">;
        isActive: import("convex/values").VBoolean<boolean, "required">;
        lowStockThreshold: import("convex/values").VFloat64<number | undefined, "optional">;
        assetValue: import("convex/values").VFloat64<number | undefined, "optional">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "name" | "imageStorageId" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "isActive" | "unit" | "lowStockThreshold" | "assetValue">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_clinic_name: ["clinicId", "name", "_creationTime"];
    }, {}, {}>;
    branchStock: import("convex/server").TableDefinition<import("convex/values").VObject<{
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        branchId: import("convex/values").GenericId<"branches">;
        stockItemId: import("convex/values").GenericId<"stockItems">;
        physicalQuantity: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        branchId: import("convex/values").VId<import("convex/values").GenericId<"branches">, "required">;
        stockItemId: import("convex/values").VId<import("convex/values").GenericId<"stockItems">, "required">;
        physicalQuantity: import("convex/values").VFloat64<number, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "branchId" | "stockItemId" | "physicalQuantity">, {
        by_branch: ["branchId", "_creationTime"];
        by_stock_item: ["stockItemId", "_creationTime"];
        by_branch_and_stock_item: ["branchId", "stockItemId", "_creationTime"];
    }, {}, {}>;
    expenses: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        notes?: string | undefined;
        branchId?: import("convex/values").GenericId<"branches"> | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        title: string;
        category: "other" | "stock_purchase";
        totalAmount: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        branchId: import("convex/values").VId<import("convex/values").GenericId<"branches"> | undefined, "optional">;
        category: import("convex/values").Validator<"other" | "stock_purchase", "required", never>;
        title: import("convex/values").VString<string, "required">;
        notes: import("convex/values").VString<string | undefined, "optional">;
        totalAmount: import("convex/values").VFloat64<number, "required">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "title" | "notes" | "branchId" | "category" | "totalAmount" | `category.${string}`>, {
        by_clinic: ["clinicId", "_creationTime"];
        by_branch: ["branchId", "_creationTime"];
        by_clinic_and_category: ["clinicId", "category", "_creationTime"];
    }, {}, {}>;
    expenseItems: import("convex/server").TableDefinition<import("convex/values").VObject<{
        description?: string | undefined;
        stockItemId?: import("convex/values").GenericId<"stockItems"> | undefined;
        quantity?: number | undefined;
        unitCost?: number | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        expenseId: import("convex/values").GenericId<"expenses">;
        totalCost: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        expenseId: import("convex/values").VId<import("convex/values").GenericId<"expenses">, "required">;
        stockItemId: import("convex/values").VId<import("convex/values").GenericId<"stockItems"> | undefined, "optional">;
        description: import("convex/values").VString<string | undefined, "optional">;
        quantity: import("convex/values").VFloat64<number | undefined, "optional">;
        unitCost: import("convex/values").VFloat64<number | undefined, "optional">;
        totalCost: import("convex/values").VFloat64<number, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "description" | "stockItemId" | "quantity" | "expenseId" | "unitCost" | "totalCost">, {
        by_expense: ["expenseId", "_creationTime"];
        by_stock_item: ["stockItemId", "_creationTime"];
    }, {}, {}>;
    invoices: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        cancelledAt?: number | undefined;
        cancellationReason?: string | undefined;
        treatmentPlanId?: import("convex/values").GenericId<"treatmentPlans"> | undefined;
        visitId?: import("convex/values").GenericId<"visits"> | undefined;
        billingPatientId?: import("convex/values").GenericId<"patients"> | undefined;
        issuedAt?: number | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        status: "issued";
        patientId: import("convex/values").GenericId<"patients">;
        dentistId: import("convex/values").GenericId<"dentists">;
        totalAmount: number;
        invoiceNumber: string | number;
        paidAmount: number;
        refundedAmount: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        invoiceNumber: import("convex/values").VUnion<string | number, [import("convex/values").VFloat64<number, "required">, import("convex/values").VString<string, "required">], "required", never>;
        patientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        billingPatientId: import("convex/values").VId<import("convex/values").GenericId<"patients"> | undefined, "optional">;
        dentistId: import("convex/values").VId<import("convex/values").GenericId<"dentists">, "required">;
        visitId: import("convex/values").VId<import("convex/values").GenericId<"visits"> | undefined, "optional">;
        treatmentPlanId: import("convex/values").VId<import("convex/values").GenericId<"treatmentPlans"> | undefined, "optional">;
        status: import("convex/values").VLiteral<"issued", "required">;
        totalAmount: import("convex/values").VFloat64<number, "required">;
        paidAmount: import("convex/values").VFloat64<number, "required">;
        refundedAmount: import("convex/values").VFloat64<number, "required">;
        issuedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        cancelledAt: import("convex/values").VFloat64<number | undefined, "optional">;
        cancellationReason: import("convex/values").VString<string | undefined, "optional">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "treatmentPlanId" | "visitId" | "totalAmount" | "invoiceNumber" | "billingPatientId" | "paidAmount" | "refundedAmount" | "issuedAt">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
        by_clinic_number: ["clinicId", "invoiceNumber", "_creationTime"];
        by_patient: ["patientId", "_creationTime"];
        by_visit: ["visitId", "_creationTime"];
        by_treatment_plan: ["treatmentPlanId", "_creationTime"];
        by_dentist: ["dentistId", "_creationTime"];
    }, {}, {}>;
    payments: import("convex/server").TableDefinition<import("convex/values").VObject<{
        notes?: string | undefined;
        createdAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        patientId: import("convex/values").GenericId<"patients">;
        method: "cash" | "card" | "bank_transfer" | "credit";
        invoiceId: import("convex/values").GenericId<"invoices">;
        paidByPatientId: import("convex/values").GenericId<"patients">;
        paidByPatientNameSnapshot: string;
        amount: number;
        effectiveAmount: number;
        paidAt: number;
        createdBy: import("convex/values").GenericId<"users">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        invoiceId: import("convex/values").VId<import("convex/values").GenericId<"invoices">, "required">;
        patientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        paidByPatientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        paidByPatientNameSnapshot: import("convex/values").VString<string, "required">;
        amount: import("convex/values").VFloat64<number, "required">;
        effectiveAmount: import("convex/values").VFloat64<number, "required">;
        method: import("convex/values").Validator<"cash" | "card" | "bank_transfer" | "credit", "required", never>;
        notes: import("convex/values").VString<string | undefined, "optional">;
        paidAt: import("convex/values").VFloat64<number, "required">;
        createdBy: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "clinicId" | "notes" | "patientId" | "method" | "invoiceId" | "paidByPatientId" | "paidByPatientNameSnapshot" | "amount" | "effectiveAmount" | "paidAt" | "createdBy" | `method.${string}`>, {
        by_invoice: ["invoiceId", "_creationTime"];
        by_clinic_paid_at: ["clinicId", "paidAt", "_creationTime"];
        by_paid_by_patient: ["paidByPatientId", "_creationTime"];
    }, {}, {}>;
    paymentRefunds: import("convex/server").TableDefinition<import("convex/values").VObject<{
        userId: import("convex/values").GenericId<"users">;
        createdAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        patientId: import("convex/values").GenericId<"patients">;
        invoiceId: import("convex/values").GenericId<"invoices">;
        amount: number;
        paymentId: import("convex/values").GenericId<"payments">;
        reason: string;
        triggeredByEntity: string;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        invoiceId: import("convex/values").VId<import("convex/values").GenericId<"invoices">, "required">;
        paymentId: import("convex/values").VId<import("convex/values").GenericId<"payments">, "required">;
        patientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        amount: import("convex/values").VFloat64<number, "required">;
        reason: import("convex/values").VString<string, "required">;
        triggeredByEntity: import("convex/values").VString<string, "required">;
        userId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "userId" | "createdAt" | "clinicId" | "patientId" | "invoiceId" | "amount" | "paymentId" | "reason" | "triggeredByEntity">, {
        by_invoice: ["invoiceId", "_creationTime"];
        by_payment: ["paymentId", "_creationTime"];
    }, {}, {}>;
    patientLedger: import("convex/server").TableDefinition<import("convex/values").VObject<{
        createdBy?: import("convex/values").GenericId<"users"> | undefined;
        type: "payment_credit" | "refund_credit" | "manual_adjustment";
        createdAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        patientId: import("convex/values").GenericId<"patients">;
        amount: number;
        balanceAfter: number;
        refType: string;
        refId: string;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        patientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        amount: import("convex/values").VFloat64<number, "required">;
        balanceAfter: import("convex/values").VFloat64<number, "required">;
        type: import("convex/values").Validator<"payment_credit" | "refund_credit" | "manual_adjustment", "required", never>;
        refType: import("convex/values").VString<string, "required">;
        refId: import("convex/values").VString<string, "required">;
        createdBy: import("convex/values").VId<import("convex/values").GenericId<"users"> | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "type" | "createdAt" | "clinicId" | "patientId" | "amount" | "createdBy" | "balanceAfter" | "refType" | "refId" | `type.${string}`>, {
        by_patient: ["patientId", "_creationTime"];
        by_patient_and_created_at: ["patientId", "createdAt", "_creationTime"];
    }, {}, {}>;
    prescriptions: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        title?: string | undefined;
        notes?: string | undefined;
        cancelledAt?: number | undefined;
        issuedAt?: number | undefined;
        clinicalDiagnosis?: string | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        status: "draft" | "cancelled" | "issued";
        patientId: import("convex/values").GenericId<"patients">;
        dentistId: import("convex/values").GenericId<"dentists">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        patientId: import("convex/values").VId<import("convex/values").GenericId<"patients">, "required">;
        dentistId: import("convex/values").VId<import("convex/values").GenericId<"dentists">, "required">;
        title: import("convex/values").VString<string | undefined, "optional">;
        clinicalDiagnosis: import("convex/values").VString<string | undefined, "optional">;
        notes: import("convex/values").VString<string | undefined, "optional">;
        status: import("convex/values").Validator<"draft" | "cancelled" | "issued", "required", never>;
        issuedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        cancelledAt: import("convex/values").VFloat64<number | undefined, "optional">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "issuedAt" | "clinicalDiagnosis">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_patient: ["patientId", "_creationTime"];
        by_dentist: ["dentistId", "_creationTime"];
    }, {}, {}>;
    prescriptionMedications: import("convex/server").TableDefinition<import("convex/values").VObject<{
        sortOrder?: number | undefined;
        quantity?: string | undefined;
        drugName?: string | undefined;
        dosage?: string | undefined;
        instructions?: string | undefined;
        route?: string | undefined;
        frequency?: string | undefined;
        duration?: string | undefined;
        specialInstructions?: string | undefined;
        name: string;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        prescriptionId: import("convex/values").GenericId<"prescriptions">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        prescriptionId: import("convex/values").VId<import("convex/values").GenericId<"prescriptions">, "required">;
        name: import("convex/values").VString<string, "required">;
        drugName: import("convex/values").VString<string | undefined, "optional">;
        dosage: import("convex/values").VString<string | undefined, "optional">;
        instructions: import("convex/values").VString<string | undefined, "optional">;
        quantity: import("convex/values").VString<string | undefined, "optional">;
        route: import("convex/values").VString<string | undefined, "optional">;
        frequency: import("convex/values").VString<string | undefined, "optional">;
        duration: import("convex/values").VString<string | undefined, "optional">;
        specialInstructions: import("convex/values").VString<string | undefined, "optional">;
        sortOrder: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "name" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "quantity" | "prescriptionId" | "drugName" | "dosage" | "instructions" | "route" | "frequency" | "duration" | "specialInstructions">, {
        by_prescription: ["prescriptionId", "_creationTime"];
    }, {}, {}>;
    prescriptionTemplates: import("convex/server").TableDefinition<import("convex/values").VObject<{
        deletedAt?: number | undefined;
        name: string;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        name: import("convex/values").VString<string, "required">;
        deletedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_clinic_name: ["clinicId", "name", "_creationTime"];
    }, {}, {}>;
    prescriptionTemplateMedications: import("convex/server").TableDefinition<import("convex/values").VObject<{
        dosage?: string | undefined;
        route?: string | undefined;
        frequency?: string | undefined;
        duration?: string | undefined;
        specialInstructions?: string | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        sortOrder: number;
        drugName: string;
        templateId: import("convex/values").GenericId<"prescriptionTemplates">;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        templateId: import("convex/values").VId<import("convex/values").GenericId<"prescriptionTemplates">, "required">;
        drugName: import("convex/values").VString<string, "required">;
        dosage: import("convex/values").VString<string | undefined, "optional">;
        route: import("convex/values").VString<string | undefined, "optional">;
        frequency: import("convex/values").VString<string | undefined, "optional">;
        duration: import("convex/values").VString<string | undefined, "optional">;
        specialInstructions: import("convex/values").VString<string | undefined, "optional">;
        sortOrder: import("convex/values").VFloat64<number, "required">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "drugName" | "dosage" | "route" | "frequency" | "duration" | "specialInstructions" | "templateId">, {
        by_template: ["templateId", "_creationTime"];
        by_clinic: ["clinicId", "_creationTime"];
    }, {}, {}>;
    exportJobs: import("convex/server").TableDefinition<import("convex/values").VObject<{
        startedAt?: number | undefined;
        storageId?: import("convex/values").GenericId<"_storage"> | undefined;
        fileName?: string | undefined;
        branchId?: import("convex/values").GenericId<"branches"> | undefined;
        filtersJson?: string | undefined;
        search?: string | undefined;
        fileSizeBytes?: number | undefined;
        rowCount?: number | undefined;
        errorMessage?: string | undefined;
        finishedAt?: number | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        status: "cancelled" | "completed" | "pending" | "processing" | "failed";
        entityType: "payments" | "invoices" | "expenses";
        createdBy: import("convex/values").GenericId<"users">;
        duration: "last_day" | "last_week" | "last_month" | "last_year" | "all_time";
        format: "csv" | "xlsx";
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        createdBy: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        entityType: import("convex/values").Validator<"payments" | "invoices" | "expenses", "required", never>;
        format: import("convex/values").Validator<"csv" | "xlsx", "required", never>;
        status: import("convex/values").Validator<"cancelled" | "completed" | "pending" | "processing" | "failed", "required", never>;
        duration: import("convex/values").Validator<"last_day" | "last_week" | "last_month" | "last_year" | "all_time", "required", never>;
        branchId: import("convex/values").VId<import("convex/values").GenericId<"branches"> | undefined, "optional">;
        filtersJson: import("convex/values").VString<string | undefined, "optional">;
        search: import("convex/values").VString<string | undefined, "optional">;
        storageId: import("convex/values").VId<import("convex/values").GenericId<"_storage"> | undefined, "optional">;
        fileName: import("convex/values").VString<string | undefined, "optional">;
        fileSizeBytes: import("convex/values").VFloat64<number | undefined, "optional">;
        rowCount: import("convex/values").VFloat64<number | undefined, "optional">;
        errorMessage: import("convex/values").VString<string | undefined, "optional">;
        startedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        finishedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "status" | `status.${string}` | "startedAt" | "entityType" | "storageId" | "fileName" | "branchId" | "createdBy" | "duration" | "format" | "filtersJson" | "search" | "fileSizeBytes" | "rowCount" | "errorMessage" | "finishedAt" | `entityType.${string}` | `duration.${string}` | `format.${string}`>, {
        by_clinic: ["clinicId", "_creationTime"];
        by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
        by_clinic_and_entity_type: ["clinicId", "entityType", "_creationTime"];
        by_status: ["status", "_creationTime"];
    }, {}, {}>;
    bugReports: import("convex/server").TableDefinition<import("convex/values").VObject<{
        description?: string | undefined;
        metadata?: any;
        replayStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
        replayContentType?: "application/json" | "application/gzip" | undefined;
        replaySizeBytes?: number | undefined;
        notionPageId?: string | undefined;
        notionPageUrl?: string | undefined;
        notionSyncedAt?: number | undefined;
        notionLastAttemptAt?: number | undefined;
        notionSyncError?: string | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        title: string;
        notionSyncStatus: "pending" | "failed" | "syncing" | "synced" | "skipped";
        reportedByUserId: import("convex/values").GenericId<"users">;
        reportedByName: string;
        reportedByEmail: string;
        currentUrl: string;
        userAgent: string;
        recordedAt: number;
        durationMs: number;
        eventCount: number;
        notionSyncAttempts: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        reportedByUserId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        reportedByName: import("convex/values").VString<string, "required">;
        reportedByEmail: import("convex/values").VString<string, "required">;
        title: import("convex/values").VString<string, "required">;
        description: import("convex/values").VString<string | undefined, "optional">;
        currentUrl: import("convex/values").VString<string, "required">;
        userAgent: import("convex/values").VString<string, "required">;
        recordedAt: import("convex/values").VFloat64<number, "required">;
        durationMs: import("convex/values").VFloat64<number, "required">;
        eventCount: import("convex/values").VFloat64<number, "required">;
        replayStorageId: import("convex/values").VId<import("convex/values").GenericId<"_storage"> | undefined, "optional">;
        replayContentType: import("convex/values").VUnion<"application/json" | "application/gzip" | undefined, [import("convex/values").VLiteral<"application/json", "required">, import("convex/values").VLiteral<"application/gzip", "required">], "optional", never>;
        replaySizeBytes: import("convex/values").VFloat64<number | undefined, "optional">;
        metadata: import("convex/values").VAny<any, "optional", string>;
        notionSyncStatus: import("convex/values").VUnion<"pending" | "failed" | "syncing" | "synced" | "skipped", [import("convex/values").VLiteral<"pending", "required">, import("convex/values").VLiteral<"syncing", "required">, import("convex/values").VLiteral<"synced", "required">, import("convex/values").VLiteral<"failed", "required">, import("convex/values").VLiteral<"skipped", "required">], "required", never>;
        notionPageId: import("convex/values").VString<string | undefined, "optional">;
        notionPageUrl: import("convex/values").VString<string | undefined, "optional">;
        notionSyncedAt: import("convex/values").VFloat64<number | undefined, "optional">;
        notionLastAttemptAt: import("convex/values").VFloat64<number | undefined, "optional">;
        notionSyncAttempts: import("convex/values").VFloat64<number, "required">;
        notionSyncError: import("convex/values").VString<string | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "updatedAt" | "clinicId" | "description" | "title" | "metadata" | `metadata.${string}` | "notionSyncStatus" | "reportedByUserId" | "reportedByName" | "reportedByEmail" | "currentUrl" | "userAgent" | "recordedAt" | "durationMs" | "eventCount" | "replayStorageId" | "replayContentType" | "replaySizeBytes" | "notionPageId" | "notionPageUrl" | "notionSyncedAt" | "notionLastAttemptAt" | "notionSyncAttempts" | "notionSyncError">, {
        by_clinic: ["clinicId", "_creationTime"];
        by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
        by_reported_by_user_and_created_at: ["reportedByUserId", "createdAt", "_creationTime"];
        by_notion_sync_status: ["notionSyncStatus", "_creationTime"];
        by_created_at: ["createdAt", "_creationTime"];
    }, {}, {}>;
    bugReportReplayBookmarks: import("convex/server").TableDefinition<import("convex/values").VObject<{
        description?: string | undefined;
        createdAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        title: string;
        createdByUserId: import("convex/values").GenericId<"users">;
        bugReportId: import("convex/values").GenericId<"bugReports">;
        offsetMs: number;
    }, {
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        bugReportId: import("convex/values").VId<import("convex/values").GenericId<"bugReports">, "required">;
        createdByUserId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        offsetMs: import("convex/values").VFloat64<number, "required">;
        title: import("convex/values").VString<string, "required">;
        description: import("convex/values").VString<string | undefined, "optional">;
        createdAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "createdAt" | "clinicId" | "description" | "title" | "createdByUserId" | "bugReportId" | "offsetMs">, {
        by_bug_report_and_created_at: ["bugReportId", "createdAt", "_creationTime"];
        by_clinic_and_bug_report: ["clinicId", "bugReportId", "_creationTime"];
    }, {}, {}>;
    savedFilters: import("convex/server").TableDefinition<import("convex/values").VObject<{
        userId: import("convex/values").GenericId<"users">;
        name: string;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        feature: string;
        filterData: any;
    }, {
        userId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics">, "required">;
        feature: import("convex/values").VString<string, "required">;
        name: import("convex/values").VString<string, "required">;
        filterData: import("convex/values").VAny<any, "required", string>;
        createdAt: import("convex/values").VFloat64<number, "required">;
        updatedAt: import("convex/values").VFloat64<number, "required">;
    }, "required", "userId" | "name" | "createdAt" | "updatedAt" | "clinicId" | "feature" | "filterData" | `filterData.${string}`>, {
        by_user_and_clinic_and_feature: ["userId", "clinicId", "feature", "_creationTime"];
        by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
    }, {}, {}>;
    authAccounts: import("convex/server").TableDefinition<import("convex/values").VObject<{
        secret?: string | undefined;
        emailVerified?: string | undefined;
        phoneVerified?: string | undefined;
        userId: import("convex/values").GenericId<"users">;
        provider: string;
        providerAccountId: string;
    }, {
        userId: import("convex/values").VId<import("convex/values").GenericId<"users">, "required">;
        provider: import("convex/values").VString<string, "required">;
        providerAccountId: import("convex/values").VString<string, "required">;
        secret: import("convex/values").VString<string | undefined, "optional">;
        emailVerified: import("convex/values").VString<string | undefined, "optional">;
        phoneVerified: import("convex/values").VString<string | undefined, "optional">;
    }, "required", "secret" | "userId" | "provider" | "providerAccountId" | "emailVerified" | "phoneVerified">, {
        userIdAndProvider: ["userId", "provider", "_creationTime"];
        providerAndAccountId: ["provider", "providerAccountId", "_creationTime"];
    }, {}, {}>;
    authRefreshTokens: import("convex/server").TableDefinition<import("convex/values").VObject<{
        firstUsedTime?: number | undefined;
        parentRefreshTokenId?: import("convex/values").GenericId<"authRefreshTokens"> | undefined;
        expirationTime: number;
        sessionId: import("convex/values").GenericId<"authSessions">;
    }, {
        sessionId: import("convex/values").VId<import("convex/values").GenericId<"authSessions">, "required">;
        expirationTime: import("convex/values").VFloat64<number, "required">;
        firstUsedTime: import("convex/values").VFloat64<number | undefined, "optional">;
        parentRefreshTokenId: import("convex/values").VId<import("convex/values").GenericId<"authRefreshTokens"> | undefined, "optional">;
    }, "required", "expirationTime" | "sessionId" | "firstUsedTime" | "parentRefreshTokenId">, {
        sessionId: ["sessionId", "_creationTime"];
        sessionIdAndParentRefreshTokenId: ["sessionId", "parentRefreshTokenId", "_creationTime"];
    }, {}, {}>;
    authVerificationCodes: import("convex/server").TableDefinition<import("convex/values").VObject<{
        emailVerified?: string | undefined;
        phoneVerified?: string | undefined;
        verifier?: string | undefined;
        expirationTime: number;
        provider: string;
        accountId: import("convex/values").GenericId<"authAccounts">;
        code: string;
    }, {
        accountId: import("convex/values").VId<import("convex/values").GenericId<"authAccounts">, "required">;
        provider: import("convex/values").VString<string, "required">;
        code: import("convex/values").VString<string, "required">;
        expirationTime: import("convex/values").VFloat64<number, "required">;
        verifier: import("convex/values").VString<string | undefined, "optional">;
        emailVerified: import("convex/values").VString<string | undefined, "optional">;
        phoneVerified: import("convex/values").VString<string | undefined, "optional">;
    }, "required", "expirationTime" | "provider" | "emailVerified" | "phoneVerified" | "accountId" | "code" | "verifier">, {
        accountId: ["accountId", "_creationTime"];
        code: ["code", "_creationTime"];
    }, {}, {}>;
    authVerifiers: import("convex/server").TableDefinition<import("convex/values").VObject<{
        sessionId?: import("convex/values").GenericId<"authSessions"> | undefined;
        signature?: string | undefined;
    }, {
        sessionId: import("convex/values").VId<import("convex/values").GenericId<"authSessions"> | undefined, "optional">;
        signature: import("convex/values").VString<string | undefined, "optional">;
    }, "required", "sessionId" | "signature">, {
        signature: ["signature", "_creationTime"];
    }, {}, {}>;
    authRateLimits: import("convex/server").TableDefinition<import("convex/values").VObject<{
        identifier: string;
        lastAttemptTime: number;
        attemptsLeft: number;
    }, {
        identifier: import("convex/values").VString<string, "required">;
        lastAttemptTime: import("convex/values").VFloat64<number, "required">;
        attemptsLeft: import("convex/values").VFloat64<number, "required">;
    }, "required", "identifier" | "lastAttemptTime" | "attemptsLeft">, {
        identifier: ["identifier", "_creationTime"];
    }, {}, {}>;
}, true>;
export default _default;
