import type { CustomCtx as InferCustomCtx } from "convex-helpers/server/customFunctions";
import type { Doc, Id } from "./_generated/dataModel";
import type { PermissionString } from "./lib/rbac/constants";
export type { PermissionString } from "./lib/rbac/constants";
export declare const authedQuery: import("convex-helpers/server/customFunctions").CustomBuilder<"query", {}, {
    userId: Id<"users">;
    currentUser: Doc<"users">;
}, {}, import("convex/server").GenericQueryCtx<{
    payments: {
        document: {
            _id: import("convex/values").GenericId<"payments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "notes" | "patientId" | "method" | "invoiceId" | "paidByPatientId" | "paidByPatientNameSnapshot" | "amount" | "effectiveAmount" | "paidAt" | "createdBy" | `method.${string}`) | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_clinic_paid_at: ["clinicId", "paidAt", "_creationTime"];
            by_paid_by_patient: ["paidByPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invoices: {
        document: {
            _id: import("convex/values").GenericId<"invoices">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "treatmentPlanId" | "visitId" | "totalAmount" | "invoiceNumber" | "billingPatientId" | "paidAmount" | "refundedAmount" | "issuedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_number: ["clinicId", "invoiceNumber", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_visit: ["visitId", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenses: {
        document: {
            _id: import("convex/values").GenericId<"expenses">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            branchId?: import("convex/values").GenericId<"branches"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            category: "other" | "stock_purchase";
            totalAmount: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "title" | "notes" | "branchId" | "category" | "totalAmount" | `category.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_clinic_and_category: ["clinicId", "category", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    users: {
        document: {
            _id: import("convex/values").GenericId<"users">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "image" | "imageStorageId" | "email" | "emailVerificationTime" | "phone" | "phoneVerificationTime" | "isAnonymous" | "isSuperAdmin" | "firstName" | "lastName" | "activeClinicId" | "lastSeenAt" | "archivedAt" | "archivedByUserId" | "archiveReason") | "_id";
        indexes: {
            email: ["email", "_creationTime"];
            by_archived_at: ["archivedAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinics: {
        document: {
            _id: import("convex/values").GenericId<"clinics">;
            _creationTime: number;
            logo?: string | undefined;
            logoStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
            nextInvoiceNumber?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            slug: string;
            currency: string;
            ownerId: import("convex/values").GenericId<"users">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "slug" | "logo" | "logoStorageId" | "currency" | "ownerId" | "nextInvoiceNumber") | "_id";
        indexes: {
            by_slug: ["slug", "_creationTime"];
            by_owner: ["ownerId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authSessions: {
        document: {
            _id: import("convex/values").GenericId<"authSessions">;
            _creationTime: number;
            impersonatedByUserId?: import("convex/values").GenericId<"users"> | undefined;
            impersonatedActiveClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
            impersonationStartedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            expirationTime: number;
        };
        fieldPaths: ("userId" | "expirationTime" | "impersonatedByUserId" | "impersonatedActiveClinicId" | "impersonationStartedAt" | "_creationTime") | "_id";
        indexes: {
            userId: ["userId", "_creationTime"];
            by_impersonated_by: ["impersonatedByUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    waitlistApplications: {
        document: {
            _id: import("convex/values").GenericId<"waitlistApplications">;
            _creationTime: number;
            firstName?: string | undefined;
            lastName?: string | undefined;
            email: string;
            createdAt: number;
            updatedAt: number;
        };
        fieldPaths: ("_creationTime" | "email" | "firstName" | "lastName" | "createdAt" | "updatedAt") | "_id";
        indexes: {
            by_email: ["email", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    adminImpersonationTickets: {
        document: {
            _id: import("convex/values").GenericId<"adminImpersonationTickets">;
            _creationTime: number;
            usedAt?: number | undefined;
            createdAt: number;
            ticketHash: string;
            adminUserId: import("convex/values").GenericId<"users">;
            targetUserId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "ticketHash" | "adminUserId" | "targetUserId" | "clinicId" | "expiresAt" | "usedAt") | "_id";
        indexes: {
            by_ticket_hash: ["ticketHash", "_creationTime"];
            by_admin: ["adminUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    userPreferences: {
        document: {
            _id: import("convex/values").GenericId<"userPreferences">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "language" | "primaryColor" | "foregroundOverride" | "fontSize" | "theme" | "starredColors" | "sidebar" | "sidebarLastOpen" | "hideNumbers" | "openCommandPaletteOnType" | "reduceMotion" | "unsavedChangesBehaviour" | "calendarZoom" | "useVisits" | "alwaysShowNumpad" | "calendarView" | "calendarRangeDays" | "calendarTimeZone" | "calendarTimeZoneMode" | "tablePreferences" | `language.${string}` | `foregroundOverride.${string}` | `fontSize.${string}` | `theme.${string}` | `sidebar.${string}` | `unsavedChangesBehaviour.${string}` | `calendarView.${string}` | `calendarRangeDays.${string}` | `calendarTimeZoneMode.${string}` | `tablePreferences.${string}`) | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branches: {
        document: {
            _id: import("convex/values").GenericId<"branches">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "publicId" | "code" | "address" | "city" | "state" | "postalCode" | "country" | "isMain" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_public_id: ["publicId", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    roles: {
        document: {
            _id: import("convex/values").GenericId<"roles">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            clinicId: import("convex/values").GenericId<"clinics"> | null;
            isSystem: boolean;
        };
        fieldPaths: ("_creationTime" | "name" | "clinicId" | "description" | "isSystem") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_name_and_clinic: ["name", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicMembers: {
        document: {
            _id: import("convex/values").GenericId<"clinicMembers">;
            _creationTime: number;
            deletedAt?: number | undefined;
            status?: "active" | "pending" | undefined;
            invitedBy?: import("convex/values").GenericId<"users"> | undefined;
            invitedAt?: number | undefined;
            acceptedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            roleId: import("convex/values").GenericId<"roles">;
            joinedAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "clinicId" | "deletedAt" | "roleId" | "status" | "invitedBy" | "invitedAt" | "acceptedAt" | "joinedAt") | "_id";
        indexes: {
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    permissions: {
        document: {
            _id: import("convex/values").GenericId<"permissions">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            resource: string;
            action: string;
        };
        fieldPaths: ("_creationTime" | "name" | "resource" | "action" | "description") | "_id";
        indexes: {
            by_name: ["name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    rolePermissions: {
        document: {
            _id: import("convex/values").GenericId<"rolePermissions">;
            _creationTime: number;
            roleId: import("convex/values").GenericId<"roles">;
            permissionId: import("convex/values").GenericId<"permissions">;
        };
        fieldPaths: ("_creationTime" | "roleId" | "permissionId") | "_id";
        indexes: {
            by_role: ["roleId", "_creationTime"];
            by_role_and_permission: ["roleId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    memberPermissionOverrides: {
        document: {
            _id: import("convex/values").GenericId<"memberPermissionOverrides">;
            _creationTime: number;
            permissionId: import("convex/values").GenericId<"permissions">;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            effect: "grant" | "revoke";
        };
        fieldPaths: ("_creationTime" | "permissionId" | "memberId" | "effect") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_member_and_permission: ["memberId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    dentists: {
        document: {
            _id: import("convex/values").GenericId<"dentists">;
            _creationTime: number;
            deletedAt?: number | undefined;
            licenseNumber?: string | undefined;
            specialization?: string | undefined;
            createdAt: number;
            updatedAt: number;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            color: string;
            commissionRate: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "deletedAt" | "memberId" | "licenseNumber" | "specialization" | "color" | "commissionRate") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invitations: {
        document: {
            _id: import("convex/values").GenericId<"invitations">;
            _creationTime: number;
            email: string;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
            roleId: import("convex/values").GenericId<"roles">;
            status: "pending" | "accepted" | "declined" | "expired" | "revoked";
            inviterId: import("convex/values").GenericId<"users">;
            tokenHash: string;
        };
        fieldPaths: ("_creationTime" | "email" | "createdAt" | "clinicId" | "expiresAt" | "roleId" | "status" | "inviterId" | "tokenHash") | "_id";
        indexes: {
            by_clinic_and_status: ["clinicId", "status", "_creationTime"];
            by_email: ["email", "_creationTime"];
            by_token: ["tokenHash", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicSubscriptions: {
        document: {
            _id: import("convex/values").GenericId<"clinicSubscriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | "plan" | "source" | "version" | "cancelAtPeriodEnd" | "stripeSubscriptionId" | "trialStartedAt" | "trialEndsAt" | "periodEndsAt" | "gracePeriodEndsAt" | "transitionKind" | "scheduledTransitionId" | "trialConsumedPlans" | "lastTransitionAt" | "deactivatedAt" | `status.${string}` | `plan.${string}` | `source.${string}` | `transitionKind.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    accountTrials: {
        document: {
            _id: import("convex/values").GenericId<"accountTrials">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            updatedAt: number;
            plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
            source: "system_trial" | "owner_trial" | "manual" | "stripe" | "admin";
            startedAt: number;
            endsAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "plan" | "source" | `plan.${string}` | `source.${string}` | "startedAt" | "endsAt") | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    notifications: {
        document: {
            _id: import("convex/values").GenericId<"notifications">;
            _creationTime: number;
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
        };
        fieldPaths: ("type" | "userId" | "_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "actorUserId" | "title" | "body" | "actionUrl" | "entityType" | "entityId" | "metadata" | "groupKey" | "isRead" | "readAt" | `metadata.${string}`) | "_id";
        indexes: {
            by_user_and_created_at: ["userId", "createdAt", "_creationTime"];
            by_user_and_updated_at: ["userId", "updatedAt", "_creationTime"];
            by_user_and_is_read_and_created_at: ["userId", "isRead", "createdAt", "_creationTime"];
            by_user_and_is_read_and_updated_at: ["userId", "isRead", "updatedAt", "_creationTime"];
            by_user_and_group_key_and_updated_at: ["userId", "groupKey", "updatedAt", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patients: {
        document: {
            _id: import("convex/values").GenericId<"patients">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "address" | "city" | "state" | "postalCode" | "country" | "deletedAt" | "familyId" | "customId" | "fullName" | "dateOfBirth" | "gender" | "isChild" | "photoUrl" | "photoStorageId" | "notes" | "primaryDentistId" | "createdByUserId" | "linkCode" | "linkToken" | "balance" | "totalInvoiced" | "totalPaid" | "totalUnpaid" | "visitCount" | "lastVisitAt" | `gender.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_family: ["familyId", "_creationTime"];
            by_clinic_phone: ["clinicId", "phone", "_creationTime"];
            by_clinic_custom_id: ["clinicId", "customId", "_creationTime"];
            by_clinic_primary_dentist: ["clinicId", "primaryDentistId", "_creationTime"];
            by_clinic_created_by: ["clinicId", "createdByUserId", "_creationTime"];
            by_link_code: ["linkCode", "_creationTime"];
            by_link_token: ["linkToken", "_creationTime"];
            by_user_id: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {
            search_full_name: {
                searchField: "fullName";
                filterFields: "clinicId" | "deletedAt";
            };
        };
        vectorIndexes: {};
    };
    families: {
        document: {
            _id: import("convex/values").GenericId<"families">;
            _creationTime: number;
            name?: string | undefined;
            deletedAt?: number | undefined;
            color?: string | undefined;
            headPatientId?: import("convex/values").GenericId<"patients"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "color" | "headPatientId") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_head: ["clinicId", "headPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    allergies: {
        document: {
            _id: import("convex/values").GenericId<"allergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            description?: string | undefined;
            dangerLevel?: "danger" | "normal" | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "dangerLevel" | `dangerLevel.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAllergies: {
        document: {
            _id: import("convex/values").GenericId<"patientAllergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            allergyId: import("convex/values").GenericId<"allergies">;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "allergyId") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_allergy: ["patientId", "allergyId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAttachments: {
        document: {
            _id: import("convex/values").GenericId<"patientAttachments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "storageId" | "fileName" | "mimeType" | "sizeBytes" | "uploadedBy") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatments: {
        document: {
            _id: import("convex/values").GenericId<"treatments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "code" | "deletedAt" | "description" | "color" | "price" | "sortOrder" | "isActive") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatmentPlans: {
        document: {
            _id: import("convex/values").GenericId<"treatmentPlans">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_patient_and_status: ["patientId", "status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visits: {
        document: {
            _id: import("convex/values").GenericId<"visits">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "branchId" | "treatmentPlanId" | "dentition" | "scheduledAt" | "endTime" | "patientArrivedAt" | "completedAt" | "noShowAt" | "totalPrice" | `dentition.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_patient_created_at: ["patientId", "createdAt", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_dentist_scheduled_at: ["dentistId", "scheduledAt", "_creationTime"];
            by_clinic_dentist_status: ["clinicId", "dentistId", "status", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitToothTreatments: {
        document: {
            _id: import("convex/values").GenericId<"visitToothTreatments">;
            _creationTime: number;
            priceOverride?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            treatmentId: import("convex/values").GenericId<"treatments">;
            toothNumber: number;
            catalogPrice: number;
            effectivePrice: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "treatmentId" | "toothNumber" | "catalogPrice" | "priceOverride" | "effectivePrice") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_tooth_treatment: ["visitId", "toothNumber", "treatmentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    stockItems: {
        document: {
            _id: import("convex/values").GenericId<"stockItems">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "imageStorageId" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "isActive" | "unit" | "lowStockThreshold" | "assetValue") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitStockItems: {
        document: {
            _id: import("convex/values").GenericId<"visitStockItems">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            quantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "stockItemId" | "quantity") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_and_stock_item: ["visitId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branchStock: {
        document: {
            _id: import("convex/values").GenericId<"branchStock">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            branchId: import("convex/values").GenericId<"branches">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            physicalQuantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "branchId" | "stockItemId" | "physicalQuantity") | "_id";
        indexes: {
            by_branch: ["branchId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_branch_and_stock_item: ["branchId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenseItems: {
        document: {
            _id: import("convex/values").GenericId<"expenseItems">;
            _creationTime: number;
            description?: string | undefined;
            stockItemId?: import("convex/values").GenericId<"stockItems"> | undefined;
            quantity?: number | undefined;
            unitCost?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expenseId: import("convex/values").GenericId<"expenses">;
            totalCost: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "stockItemId" | "quantity" | "expenseId" | "unitCost" | "totalCost") | "_id";
        indexes: {
            by_expense: ["expenseId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    paymentRefunds: {
        document: {
            _id: import("convex/values").GenericId<"paymentRefunds">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            invoiceId: import("convex/values").GenericId<"invoices">;
            amount: number;
            paymentId: import("convex/values").GenericId<"payments">;
            reason: string;
            triggeredByEntity: string;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "invoiceId" | "amount" | "paymentId" | "reason" | "triggeredByEntity") | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_payment: ["paymentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientLedger: {
        document: {
            _id: import("convex/values").GenericId<"patientLedger">;
            _creationTime: number;
            createdBy?: import("convex/values").GenericId<"users"> | undefined;
            type: "payment_credit" | "refund_credit" | "manual_adjustment";
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            amount: number;
            balanceAfter: number;
            refType: string;
            refId: string;
        };
        fieldPaths: ("type" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "amount" | "createdBy" | "balanceAfter" | "refType" | "refId" | `type.${string}`) | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_created_at: ["patientId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptions: {
        document: {
            _id: import("convex/values").GenericId<"prescriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "issuedAt" | "clinicalDiagnosis") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "quantity" | "prescriptionId" | "drugName" | "dosage" | "instructions" | "route" | "frequency" | "duration" | "specialInstructions") | "_id";
        indexes: {
            by_prescription: ["prescriptionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplates: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplates">;
            _creationTime: number;
            deletedAt?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplateMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplateMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "drugName" | "dosage" | "route" | "frequency" | "duration" | "specialInstructions" | "templateId") | "_id";
        indexes: {
            by_template: ["templateId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    exportJobs: {
        document: {
            _id: import("convex/values").GenericId<"exportJobs">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | `status.${string}` | "startedAt" | "entityType" | "storageId" | "fileName" | "branchId" | "createdBy" | "duration" | "format" | "filtersJson" | "search" | "fileSizeBytes" | "rowCount" | "errorMessage" | "finishedAt" | `entityType.${string}` | `duration.${string}` | `format.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_and_entity_type: ["clinicId", "entityType", "_creationTime"];
            by_status: ["status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReports: {
        document: {
            _id: import("convex/values").GenericId<"bugReports">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "title" | "metadata" | `metadata.${string}` | "notionSyncStatus" | "reportedByUserId" | "reportedByName" | "reportedByEmail" | "currentUrl" | "userAgent" | "recordedAt" | "durationMs" | "eventCount" | "replayStorageId" | "replayContentType" | "replaySizeBytes" | "notionPageId" | "notionPageUrl" | "notionSyncedAt" | "notionLastAttemptAt" | "notionSyncAttempts" | "notionSyncError") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_reported_by_user_and_created_at: ["reportedByUserId", "createdAt", "_creationTime"];
            by_notion_sync_status: ["notionSyncStatus", "_creationTime"];
            by_created_at: ["createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReportReplayBookmarks: {
        document: {
            _id: import("convex/values").GenericId<"bugReportReplayBookmarks">;
            _creationTime: number;
            description?: string | undefined;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            createdByUserId: import("convex/values").GenericId<"users">;
            bugReportId: import("convex/values").GenericId<"bugReports">;
            offsetMs: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "description" | "title" | "createdByUserId" | "bugReportId" | "offsetMs") | "_id";
        indexes: {
            by_bug_report_and_created_at: ["bugReportId", "createdAt", "_creationTime"];
            by_clinic_and_bug_report: ["clinicId", "bugReportId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    savedFilters: {
        document: {
            _id: import("convex/values").GenericId<"savedFilters">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            feature: string;
            filterData: any;
        };
        fieldPaths: ("userId" | "_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "feature" | "filterData" | `filterData.${string}`) | "_id";
        indexes: {
            by_user_and_clinic_and_feature: ["userId", "clinicId", "feature", "_creationTime"];
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authAccounts: {
        document: {
            _id: import("convex/values").GenericId<"authAccounts">;
            _creationTime: number;
            secret?: string | undefined | undefined;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            userId: import("convex/values").GenericId<"users">;
            provider: string;
            providerAccountId: string;
        };
        fieldPaths: "_id" | ("userId" | "_creationTime" | "secret" | "provider" | "providerAccountId" | "emailVerified" | "phoneVerified");
        indexes: {
            userIdAndProvider: ["userId", "provider", "_creationTime"];
            providerAndAccountId: ["provider", "providerAccountId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRefreshTokens: {
        document: {
            _id: import("convex/values").GenericId<"authRefreshTokens">;
            _creationTime: number;
            firstUsedTime?: number | undefined | undefined;
            parentRefreshTokenId?: import("convex/values").GenericId<"authRefreshTokens"> | undefined;
            expirationTime: number;
            sessionId: import("convex/values").GenericId<"authSessions">;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "sessionId" | "firstUsedTime" | "parentRefreshTokenId");
        indexes: {
            sessionId: ["sessionId", "_creationTime"];
            sessionIdAndParentRefreshTokenId: ["sessionId", "parentRefreshTokenId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerificationCodes: {
        document: {
            _id: import("convex/values").GenericId<"authVerificationCodes">;
            _creationTime: number;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            verifier?: string | undefined | undefined;
            expirationTime: number;
            provider: string;
            accountId: import("convex/values").GenericId<"authAccounts">;
            code: string;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "code" | "provider" | "emailVerified" | "phoneVerified" | "accountId" | "verifier");
        indexes: {
            accountId: ["accountId", "_creationTime"];
            code: ["code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerifiers: {
        document: {
            _id: import("convex/values").GenericId<"authVerifiers">;
            _creationTime: number;
            sessionId?: import("convex/values").GenericId<"authSessions"> | undefined;
            signature?: string | undefined | undefined;
        };
        fieldPaths: "_id" | ("_creationTime" | "sessionId" | "signature");
        indexes: {
            signature: ["signature", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRateLimits: {
        document: {
            _id: import("convex/values").GenericId<"authRateLimits">;
            _creationTime: number;
            identifier: string;
            lastAttemptTime: number;
            attemptsLeft: number;
        };
        fieldPaths: "_id" | ("_creationTime" | "identifier" | "lastAttemptTime" | "attemptsLeft");
        indexes: {
            identifier: ["identifier", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
}>, "public", object>;
export declare const authedMutation: import("convex-helpers/server/customFunctions").CustomBuilder<"mutation", {}, {
    userId: Id<"users">;
    currentUser: Doc<"users">;
}, {}, import("convex/server").GenericMutationCtx<{
    payments: {
        document: {
            _id: import("convex/values").GenericId<"payments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "notes" | "patientId" | "method" | "invoiceId" | "paidByPatientId" | "paidByPatientNameSnapshot" | "amount" | "effectiveAmount" | "paidAt" | "createdBy" | `method.${string}`) | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_clinic_paid_at: ["clinicId", "paidAt", "_creationTime"];
            by_paid_by_patient: ["paidByPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invoices: {
        document: {
            _id: import("convex/values").GenericId<"invoices">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "treatmentPlanId" | "visitId" | "totalAmount" | "invoiceNumber" | "billingPatientId" | "paidAmount" | "refundedAmount" | "issuedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_number: ["clinicId", "invoiceNumber", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_visit: ["visitId", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenses: {
        document: {
            _id: import("convex/values").GenericId<"expenses">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            branchId?: import("convex/values").GenericId<"branches"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            category: "other" | "stock_purchase";
            totalAmount: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "title" | "notes" | "branchId" | "category" | "totalAmount" | `category.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_clinic_and_category: ["clinicId", "category", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    users: {
        document: {
            _id: import("convex/values").GenericId<"users">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "image" | "imageStorageId" | "email" | "emailVerificationTime" | "phone" | "phoneVerificationTime" | "isAnonymous" | "isSuperAdmin" | "firstName" | "lastName" | "activeClinicId" | "lastSeenAt" | "archivedAt" | "archivedByUserId" | "archiveReason") | "_id";
        indexes: {
            email: ["email", "_creationTime"];
            by_archived_at: ["archivedAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinics: {
        document: {
            _id: import("convex/values").GenericId<"clinics">;
            _creationTime: number;
            logo?: string | undefined;
            logoStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
            nextInvoiceNumber?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            slug: string;
            currency: string;
            ownerId: import("convex/values").GenericId<"users">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "slug" | "logo" | "logoStorageId" | "currency" | "ownerId" | "nextInvoiceNumber") | "_id";
        indexes: {
            by_slug: ["slug", "_creationTime"];
            by_owner: ["ownerId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authSessions: {
        document: {
            _id: import("convex/values").GenericId<"authSessions">;
            _creationTime: number;
            impersonatedByUserId?: import("convex/values").GenericId<"users"> | undefined;
            impersonatedActiveClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
            impersonationStartedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            expirationTime: number;
        };
        fieldPaths: ("userId" | "expirationTime" | "impersonatedByUserId" | "impersonatedActiveClinicId" | "impersonationStartedAt" | "_creationTime") | "_id";
        indexes: {
            userId: ["userId", "_creationTime"];
            by_impersonated_by: ["impersonatedByUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    waitlistApplications: {
        document: {
            _id: import("convex/values").GenericId<"waitlistApplications">;
            _creationTime: number;
            firstName?: string | undefined;
            lastName?: string | undefined;
            email: string;
            createdAt: number;
            updatedAt: number;
        };
        fieldPaths: ("_creationTime" | "email" | "firstName" | "lastName" | "createdAt" | "updatedAt") | "_id";
        indexes: {
            by_email: ["email", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    adminImpersonationTickets: {
        document: {
            _id: import("convex/values").GenericId<"adminImpersonationTickets">;
            _creationTime: number;
            usedAt?: number | undefined;
            createdAt: number;
            ticketHash: string;
            adminUserId: import("convex/values").GenericId<"users">;
            targetUserId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "ticketHash" | "adminUserId" | "targetUserId" | "clinicId" | "expiresAt" | "usedAt") | "_id";
        indexes: {
            by_ticket_hash: ["ticketHash", "_creationTime"];
            by_admin: ["adminUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    userPreferences: {
        document: {
            _id: import("convex/values").GenericId<"userPreferences">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "language" | "primaryColor" | "foregroundOverride" | "fontSize" | "theme" | "starredColors" | "sidebar" | "sidebarLastOpen" | "hideNumbers" | "openCommandPaletteOnType" | "reduceMotion" | "unsavedChangesBehaviour" | "calendarZoom" | "useVisits" | "alwaysShowNumpad" | "calendarView" | "calendarRangeDays" | "calendarTimeZone" | "calendarTimeZoneMode" | "tablePreferences" | `language.${string}` | `foregroundOverride.${string}` | `fontSize.${string}` | `theme.${string}` | `sidebar.${string}` | `unsavedChangesBehaviour.${string}` | `calendarView.${string}` | `calendarRangeDays.${string}` | `calendarTimeZoneMode.${string}` | `tablePreferences.${string}`) | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branches: {
        document: {
            _id: import("convex/values").GenericId<"branches">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "publicId" | "code" | "address" | "city" | "state" | "postalCode" | "country" | "isMain" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_public_id: ["publicId", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    roles: {
        document: {
            _id: import("convex/values").GenericId<"roles">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            clinicId: import("convex/values").GenericId<"clinics"> | null;
            isSystem: boolean;
        };
        fieldPaths: ("_creationTime" | "name" | "clinicId" | "description" | "isSystem") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_name_and_clinic: ["name", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicMembers: {
        document: {
            _id: import("convex/values").GenericId<"clinicMembers">;
            _creationTime: number;
            deletedAt?: number | undefined;
            status?: "active" | "pending" | undefined;
            invitedBy?: import("convex/values").GenericId<"users"> | undefined;
            invitedAt?: number | undefined;
            acceptedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            roleId: import("convex/values").GenericId<"roles">;
            joinedAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "clinicId" | "deletedAt" | "roleId" | "status" | "invitedBy" | "invitedAt" | "acceptedAt" | "joinedAt") | "_id";
        indexes: {
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    permissions: {
        document: {
            _id: import("convex/values").GenericId<"permissions">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            resource: string;
            action: string;
        };
        fieldPaths: ("_creationTime" | "name" | "resource" | "action" | "description") | "_id";
        indexes: {
            by_name: ["name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    rolePermissions: {
        document: {
            _id: import("convex/values").GenericId<"rolePermissions">;
            _creationTime: number;
            roleId: import("convex/values").GenericId<"roles">;
            permissionId: import("convex/values").GenericId<"permissions">;
        };
        fieldPaths: ("_creationTime" | "roleId" | "permissionId") | "_id";
        indexes: {
            by_role: ["roleId", "_creationTime"];
            by_role_and_permission: ["roleId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    memberPermissionOverrides: {
        document: {
            _id: import("convex/values").GenericId<"memberPermissionOverrides">;
            _creationTime: number;
            permissionId: import("convex/values").GenericId<"permissions">;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            effect: "grant" | "revoke";
        };
        fieldPaths: ("_creationTime" | "permissionId" | "memberId" | "effect") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_member_and_permission: ["memberId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    dentists: {
        document: {
            _id: import("convex/values").GenericId<"dentists">;
            _creationTime: number;
            deletedAt?: number | undefined;
            licenseNumber?: string | undefined;
            specialization?: string | undefined;
            createdAt: number;
            updatedAt: number;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            color: string;
            commissionRate: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "deletedAt" | "memberId" | "licenseNumber" | "specialization" | "color" | "commissionRate") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invitations: {
        document: {
            _id: import("convex/values").GenericId<"invitations">;
            _creationTime: number;
            email: string;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
            roleId: import("convex/values").GenericId<"roles">;
            status: "pending" | "accepted" | "declined" | "expired" | "revoked";
            inviterId: import("convex/values").GenericId<"users">;
            tokenHash: string;
        };
        fieldPaths: ("_creationTime" | "email" | "createdAt" | "clinicId" | "expiresAt" | "roleId" | "status" | "inviterId" | "tokenHash") | "_id";
        indexes: {
            by_clinic_and_status: ["clinicId", "status", "_creationTime"];
            by_email: ["email", "_creationTime"];
            by_token: ["tokenHash", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicSubscriptions: {
        document: {
            _id: import("convex/values").GenericId<"clinicSubscriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | "plan" | "source" | "version" | "cancelAtPeriodEnd" | "stripeSubscriptionId" | "trialStartedAt" | "trialEndsAt" | "periodEndsAt" | "gracePeriodEndsAt" | "transitionKind" | "scheduledTransitionId" | "trialConsumedPlans" | "lastTransitionAt" | "deactivatedAt" | `status.${string}` | `plan.${string}` | `source.${string}` | `transitionKind.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    accountTrials: {
        document: {
            _id: import("convex/values").GenericId<"accountTrials">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            updatedAt: number;
            plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
            source: "system_trial" | "owner_trial" | "manual" | "stripe" | "admin";
            startedAt: number;
            endsAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "plan" | "source" | `plan.${string}` | `source.${string}` | "startedAt" | "endsAt") | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    notifications: {
        document: {
            _id: import("convex/values").GenericId<"notifications">;
            _creationTime: number;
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
        };
        fieldPaths: ("type" | "userId" | "_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "actorUserId" | "title" | "body" | "actionUrl" | "entityType" | "entityId" | "metadata" | "groupKey" | "isRead" | "readAt" | `metadata.${string}`) | "_id";
        indexes: {
            by_user_and_created_at: ["userId", "createdAt", "_creationTime"];
            by_user_and_updated_at: ["userId", "updatedAt", "_creationTime"];
            by_user_and_is_read_and_created_at: ["userId", "isRead", "createdAt", "_creationTime"];
            by_user_and_is_read_and_updated_at: ["userId", "isRead", "updatedAt", "_creationTime"];
            by_user_and_group_key_and_updated_at: ["userId", "groupKey", "updatedAt", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patients: {
        document: {
            _id: import("convex/values").GenericId<"patients">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "address" | "city" | "state" | "postalCode" | "country" | "deletedAt" | "familyId" | "customId" | "fullName" | "dateOfBirth" | "gender" | "isChild" | "photoUrl" | "photoStorageId" | "notes" | "primaryDentistId" | "createdByUserId" | "linkCode" | "linkToken" | "balance" | "totalInvoiced" | "totalPaid" | "totalUnpaid" | "visitCount" | "lastVisitAt" | `gender.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_family: ["familyId", "_creationTime"];
            by_clinic_phone: ["clinicId", "phone", "_creationTime"];
            by_clinic_custom_id: ["clinicId", "customId", "_creationTime"];
            by_clinic_primary_dentist: ["clinicId", "primaryDentistId", "_creationTime"];
            by_clinic_created_by: ["clinicId", "createdByUserId", "_creationTime"];
            by_link_code: ["linkCode", "_creationTime"];
            by_link_token: ["linkToken", "_creationTime"];
            by_user_id: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {
            search_full_name: {
                searchField: "fullName";
                filterFields: "clinicId" | "deletedAt";
            };
        };
        vectorIndexes: {};
    };
    families: {
        document: {
            _id: import("convex/values").GenericId<"families">;
            _creationTime: number;
            name?: string | undefined;
            deletedAt?: number | undefined;
            color?: string | undefined;
            headPatientId?: import("convex/values").GenericId<"patients"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "color" | "headPatientId") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_head: ["clinicId", "headPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    allergies: {
        document: {
            _id: import("convex/values").GenericId<"allergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            description?: string | undefined;
            dangerLevel?: "danger" | "normal" | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "dangerLevel" | `dangerLevel.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAllergies: {
        document: {
            _id: import("convex/values").GenericId<"patientAllergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            allergyId: import("convex/values").GenericId<"allergies">;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "allergyId") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_allergy: ["patientId", "allergyId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAttachments: {
        document: {
            _id: import("convex/values").GenericId<"patientAttachments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "storageId" | "fileName" | "mimeType" | "sizeBytes" | "uploadedBy") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatments: {
        document: {
            _id: import("convex/values").GenericId<"treatments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "code" | "deletedAt" | "description" | "color" | "price" | "sortOrder" | "isActive") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatmentPlans: {
        document: {
            _id: import("convex/values").GenericId<"treatmentPlans">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_patient_and_status: ["patientId", "status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visits: {
        document: {
            _id: import("convex/values").GenericId<"visits">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "branchId" | "treatmentPlanId" | "dentition" | "scheduledAt" | "endTime" | "patientArrivedAt" | "completedAt" | "noShowAt" | "totalPrice" | `dentition.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_patient_created_at: ["patientId", "createdAt", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_dentist_scheduled_at: ["dentistId", "scheduledAt", "_creationTime"];
            by_clinic_dentist_status: ["clinicId", "dentistId", "status", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitToothTreatments: {
        document: {
            _id: import("convex/values").GenericId<"visitToothTreatments">;
            _creationTime: number;
            priceOverride?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            treatmentId: import("convex/values").GenericId<"treatments">;
            toothNumber: number;
            catalogPrice: number;
            effectivePrice: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "treatmentId" | "toothNumber" | "catalogPrice" | "priceOverride" | "effectivePrice") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_tooth_treatment: ["visitId", "toothNumber", "treatmentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    stockItems: {
        document: {
            _id: import("convex/values").GenericId<"stockItems">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "imageStorageId" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "isActive" | "unit" | "lowStockThreshold" | "assetValue") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitStockItems: {
        document: {
            _id: import("convex/values").GenericId<"visitStockItems">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            quantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "stockItemId" | "quantity") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_and_stock_item: ["visitId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branchStock: {
        document: {
            _id: import("convex/values").GenericId<"branchStock">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            branchId: import("convex/values").GenericId<"branches">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            physicalQuantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "branchId" | "stockItemId" | "physicalQuantity") | "_id";
        indexes: {
            by_branch: ["branchId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_branch_and_stock_item: ["branchId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenseItems: {
        document: {
            _id: import("convex/values").GenericId<"expenseItems">;
            _creationTime: number;
            description?: string | undefined;
            stockItemId?: import("convex/values").GenericId<"stockItems"> | undefined;
            quantity?: number | undefined;
            unitCost?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expenseId: import("convex/values").GenericId<"expenses">;
            totalCost: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "stockItemId" | "quantity" | "expenseId" | "unitCost" | "totalCost") | "_id";
        indexes: {
            by_expense: ["expenseId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    paymentRefunds: {
        document: {
            _id: import("convex/values").GenericId<"paymentRefunds">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            invoiceId: import("convex/values").GenericId<"invoices">;
            amount: number;
            paymentId: import("convex/values").GenericId<"payments">;
            reason: string;
            triggeredByEntity: string;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "invoiceId" | "amount" | "paymentId" | "reason" | "triggeredByEntity") | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_payment: ["paymentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientLedger: {
        document: {
            _id: import("convex/values").GenericId<"patientLedger">;
            _creationTime: number;
            createdBy?: import("convex/values").GenericId<"users"> | undefined;
            type: "payment_credit" | "refund_credit" | "manual_adjustment";
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            amount: number;
            balanceAfter: number;
            refType: string;
            refId: string;
        };
        fieldPaths: ("type" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "amount" | "createdBy" | "balanceAfter" | "refType" | "refId" | `type.${string}`) | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_created_at: ["patientId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptions: {
        document: {
            _id: import("convex/values").GenericId<"prescriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "issuedAt" | "clinicalDiagnosis") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "quantity" | "prescriptionId" | "drugName" | "dosage" | "instructions" | "route" | "frequency" | "duration" | "specialInstructions") | "_id";
        indexes: {
            by_prescription: ["prescriptionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplates: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplates">;
            _creationTime: number;
            deletedAt?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplateMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplateMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "drugName" | "dosage" | "route" | "frequency" | "duration" | "specialInstructions" | "templateId") | "_id";
        indexes: {
            by_template: ["templateId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    exportJobs: {
        document: {
            _id: import("convex/values").GenericId<"exportJobs">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | `status.${string}` | "startedAt" | "entityType" | "storageId" | "fileName" | "branchId" | "createdBy" | "duration" | "format" | "filtersJson" | "search" | "fileSizeBytes" | "rowCount" | "errorMessage" | "finishedAt" | `entityType.${string}` | `duration.${string}` | `format.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_and_entity_type: ["clinicId", "entityType", "_creationTime"];
            by_status: ["status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReports: {
        document: {
            _id: import("convex/values").GenericId<"bugReports">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "title" | "metadata" | `metadata.${string}` | "notionSyncStatus" | "reportedByUserId" | "reportedByName" | "reportedByEmail" | "currentUrl" | "userAgent" | "recordedAt" | "durationMs" | "eventCount" | "replayStorageId" | "replayContentType" | "replaySizeBytes" | "notionPageId" | "notionPageUrl" | "notionSyncedAt" | "notionLastAttemptAt" | "notionSyncAttempts" | "notionSyncError") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_reported_by_user_and_created_at: ["reportedByUserId", "createdAt", "_creationTime"];
            by_notion_sync_status: ["notionSyncStatus", "_creationTime"];
            by_created_at: ["createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReportReplayBookmarks: {
        document: {
            _id: import("convex/values").GenericId<"bugReportReplayBookmarks">;
            _creationTime: number;
            description?: string | undefined;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            createdByUserId: import("convex/values").GenericId<"users">;
            bugReportId: import("convex/values").GenericId<"bugReports">;
            offsetMs: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "description" | "title" | "createdByUserId" | "bugReportId" | "offsetMs") | "_id";
        indexes: {
            by_bug_report_and_created_at: ["bugReportId", "createdAt", "_creationTime"];
            by_clinic_and_bug_report: ["clinicId", "bugReportId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    savedFilters: {
        document: {
            _id: import("convex/values").GenericId<"savedFilters">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            feature: string;
            filterData: any;
        };
        fieldPaths: ("userId" | "_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "feature" | "filterData" | `filterData.${string}`) | "_id";
        indexes: {
            by_user_and_clinic_and_feature: ["userId", "clinicId", "feature", "_creationTime"];
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authAccounts: {
        document: {
            _id: import("convex/values").GenericId<"authAccounts">;
            _creationTime: number;
            secret?: string | undefined | undefined;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            userId: import("convex/values").GenericId<"users">;
            provider: string;
            providerAccountId: string;
        };
        fieldPaths: "_id" | ("userId" | "_creationTime" | "secret" | "provider" | "providerAccountId" | "emailVerified" | "phoneVerified");
        indexes: {
            userIdAndProvider: ["userId", "provider", "_creationTime"];
            providerAndAccountId: ["provider", "providerAccountId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRefreshTokens: {
        document: {
            _id: import("convex/values").GenericId<"authRefreshTokens">;
            _creationTime: number;
            firstUsedTime?: number | undefined | undefined;
            parentRefreshTokenId?: import("convex/values").GenericId<"authRefreshTokens"> | undefined;
            expirationTime: number;
            sessionId: import("convex/values").GenericId<"authSessions">;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "sessionId" | "firstUsedTime" | "parentRefreshTokenId");
        indexes: {
            sessionId: ["sessionId", "_creationTime"];
            sessionIdAndParentRefreshTokenId: ["sessionId", "parentRefreshTokenId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerificationCodes: {
        document: {
            _id: import("convex/values").GenericId<"authVerificationCodes">;
            _creationTime: number;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            verifier?: string | undefined | undefined;
            expirationTime: number;
            provider: string;
            accountId: import("convex/values").GenericId<"authAccounts">;
            code: string;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "code" | "provider" | "emailVerified" | "phoneVerified" | "accountId" | "verifier");
        indexes: {
            accountId: ["accountId", "_creationTime"];
            code: ["code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerifiers: {
        document: {
            _id: import("convex/values").GenericId<"authVerifiers">;
            _creationTime: number;
            sessionId?: import("convex/values").GenericId<"authSessions"> | undefined;
            signature?: string | undefined | undefined;
        };
        fieldPaths: "_id" | ("_creationTime" | "sessionId" | "signature");
        indexes: {
            signature: ["signature", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRateLimits: {
        document: {
            _id: import("convex/values").GenericId<"authRateLimits">;
            _creationTime: number;
            identifier: string;
            lastAttemptTime: number;
            attemptsLeft: number;
        };
        fieldPaths: "_id" | ("_creationTime" | "identifier" | "lastAttemptTime" | "attemptsLeft");
        indexes: {
            identifier: ["identifier", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
}>, "public", object>;
export declare const activeClinicQuery: import("convex-helpers/server/customFunctions").CustomBuilder<"query", {}, {
    memberId: Id<"clinicMembers">;
    roleId: Id<"roles">;
    roleName: string;
    isOwner: boolean;
    permissions: ReadonlySet<string>;
    dentistId: Id<"dentists"> | null;
    commissionRate: number | null;
    clinicId: import("convex/values").GenericId<"clinics">;
    userId: Id<"users">;
    currentUser: Doc<"users">;
}, {}, import("convex/server").GenericQueryCtx<{
    payments: {
        document: {
            _id: import("convex/values").GenericId<"payments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "notes" | "patientId" | "method" | "invoiceId" | "paidByPatientId" | "paidByPatientNameSnapshot" | "amount" | "effectiveAmount" | "paidAt" | "createdBy" | `method.${string}`) | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_clinic_paid_at: ["clinicId", "paidAt", "_creationTime"];
            by_paid_by_patient: ["paidByPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invoices: {
        document: {
            _id: import("convex/values").GenericId<"invoices">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "treatmentPlanId" | "visitId" | "totalAmount" | "invoiceNumber" | "billingPatientId" | "paidAmount" | "refundedAmount" | "issuedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_number: ["clinicId", "invoiceNumber", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_visit: ["visitId", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenses: {
        document: {
            _id: import("convex/values").GenericId<"expenses">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            branchId?: import("convex/values").GenericId<"branches"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            category: "other" | "stock_purchase";
            totalAmount: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "title" | "notes" | "branchId" | "category" | "totalAmount" | `category.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_clinic_and_category: ["clinicId", "category", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    users: {
        document: {
            _id: import("convex/values").GenericId<"users">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "image" | "imageStorageId" | "email" | "emailVerificationTime" | "phone" | "phoneVerificationTime" | "isAnonymous" | "isSuperAdmin" | "firstName" | "lastName" | "activeClinicId" | "lastSeenAt" | "archivedAt" | "archivedByUserId" | "archiveReason") | "_id";
        indexes: {
            email: ["email", "_creationTime"];
            by_archived_at: ["archivedAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinics: {
        document: {
            _id: import("convex/values").GenericId<"clinics">;
            _creationTime: number;
            logo?: string | undefined;
            logoStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
            nextInvoiceNumber?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            slug: string;
            currency: string;
            ownerId: import("convex/values").GenericId<"users">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "slug" | "logo" | "logoStorageId" | "currency" | "ownerId" | "nextInvoiceNumber") | "_id";
        indexes: {
            by_slug: ["slug", "_creationTime"];
            by_owner: ["ownerId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authSessions: {
        document: {
            _id: import("convex/values").GenericId<"authSessions">;
            _creationTime: number;
            impersonatedByUserId?: import("convex/values").GenericId<"users"> | undefined;
            impersonatedActiveClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
            impersonationStartedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            expirationTime: number;
        };
        fieldPaths: ("userId" | "expirationTime" | "impersonatedByUserId" | "impersonatedActiveClinicId" | "impersonationStartedAt" | "_creationTime") | "_id";
        indexes: {
            userId: ["userId", "_creationTime"];
            by_impersonated_by: ["impersonatedByUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    waitlistApplications: {
        document: {
            _id: import("convex/values").GenericId<"waitlistApplications">;
            _creationTime: number;
            firstName?: string | undefined;
            lastName?: string | undefined;
            email: string;
            createdAt: number;
            updatedAt: number;
        };
        fieldPaths: ("_creationTime" | "email" | "firstName" | "lastName" | "createdAt" | "updatedAt") | "_id";
        indexes: {
            by_email: ["email", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    adminImpersonationTickets: {
        document: {
            _id: import("convex/values").GenericId<"adminImpersonationTickets">;
            _creationTime: number;
            usedAt?: number | undefined;
            createdAt: number;
            ticketHash: string;
            adminUserId: import("convex/values").GenericId<"users">;
            targetUserId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "ticketHash" | "adminUserId" | "targetUserId" | "clinicId" | "expiresAt" | "usedAt") | "_id";
        indexes: {
            by_ticket_hash: ["ticketHash", "_creationTime"];
            by_admin: ["adminUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    userPreferences: {
        document: {
            _id: import("convex/values").GenericId<"userPreferences">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "language" | "primaryColor" | "foregroundOverride" | "fontSize" | "theme" | "starredColors" | "sidebar" | "sidebarLastOpen" | "hideNumbers" | "openCommandPaletteOnType" | "reduceMotion" | "unsavedChangesBehaviour" | "calendarZoom" | "useVisits" | "alwaysShowNumpad" | "calendarView" | "calendarRangeDays" | "calendarTimeZone" | "calendarTimeZoneMode" | "tablePreferences" | `language.${string}` | `foregroundOverride.${string}` | `fontSize.${string}` | `theme.${string}` | `sidebar.${string}` | `unsavedChangesBehaviour.${string}` | `calendarView.${string}` | `calendarRangeDays.${string}` | `calendarTimeZoneMode.${string}` | `tablePreferences.${string}`) | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branches: {
        document: {
            _id: import("convex/values").GenericId<"branches">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "publicId" | "code" | "address" | "city" | "state" | "postalCode" | "country" | "isMain" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_public_id: ["publicId", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    roles: {
        document: {
            _id: import("convex/values").GenericId<"roles">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            clinicId: import("convex/values").GenericId<"clinics"> | null;
            isSystem: boolean;
        };
        fieldPaths: ("_creationTime" | "name" | "clinicId" | "description" | "isSystem") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_name_and_clinic: ["name", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicMembers: {
        document: {
            _id: import("convex/values").GenericId<"clinicMembers">;
            _creationTime: number;
            deletedAt?: number | undefined;
            status?: "active" | "pending" | undefined;
            invitedBy?: import("convex/values").GenericId<"users"> | undefined;
            invitedAt?: number | undefined;
            acceptedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            roleId: import("convex/values").GenericId<"roles">;
            joinedAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "clinicId" | "deletedAt" | "roleId" | "status" | "invitedBy" | "invitedAt" | "acceptedAt" | "joinedAt") | "_id";
        indexes: {
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    permissions: {
        document: {
            _id: import("convex/values").GenericId<"permissions">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            resource: string;
            action: string;
        };
        fieldPaths: ("_creationTime" | "name" | "resource" | "action" | "description") | "_id";
        indexes: {
            by_name: ["name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    rolePermissions: {
        document: {
            _id: import("convex/values").GenericId<"rolePermissions">;
            _creationTime: number;
            roleId: import("convex/values").GenericId<"roles">;
            permissionId: import("convex/values").GenericId<"permissions">;
        };
        fieldPaths: ("_creationTime" | "roleId" | "permissionId") | "_id";
        indexes: {
            by_role: ["roleId", "_creationTime"];
            by_role_and_permission: ["roleId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    memberPermissionOverrides: {
        document: {
            _id: import("convex/values").GenericId<"memberPermissionOverrides">;
            _creationTime: number;
            permissionId: import("convex/values").GenericId<"permissions">;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            effect: "grant" | "revoke";
        };
        fieldPaths: ("_creationTime" | "permissionId" | "memberId" | "effect") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_member_and_permission: ["memberId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    dentists: {
        document: {
            _id: import("convex/values").GenericId<"dentists">;
            _creationTime: number;
            deletedAt?: number | undefined;
            licenseNumber?: string | undefined;
            specialization?: string | undefined;
            createdAt: number;
            updatedAt: number;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            color: string;
            commissionRate: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "deletedAt" | "memberId" | "licenseNumber" | "specialization" | "color" | "commissionRate") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invitations: {
        document: {
            _id: import("convex/values").GenericId<"invitations">;
            _creationTime: number;
            email: string;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
            roleId: import("convex/values").GenericId<"roles">;
            status: "pending" | "accepted" | "declined" | "expired" | "revoked";
            inviterId: import("convex/values").GenericId<"users">;
            tokenHash: string;
        };
        fieldPaths: ("_creationTime" | "email" | "createdAt" | "clinicId" | "expiresAt" | "roleId" | "status" | "inviterId" | "tokenHash") | "_id";
        indexes: {
            by_clinic_and_status: ["clinicId", "status", "_creationTime"];
            by_email: ["email", "_creationTime"];
            by_token: ["tokenHash", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicSubscriptions: {
        document: {
            _id: import("convex/values").GenericId<"clinicSubscriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | "plan" | "source" | "version" | "cancelAtPeriodEnd" | "stripeSubscriptionId" | "trialStartedAt" | "trialEndsAt" | "periodEndsAt" | "gracePeriodEndsAt" | "transitionKind" | "scheduledTransitionId" | "trialConsumedPlans" | "lastTransitionAt" | "deactivatedAt" | `status.${string}` | `plan.${string}` | `source.${string}` | `transitionKind.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    accountTrials: {
        document: {
            _id: import("convex/values").GenericId<"accountTrials">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            updatedAt: number;
            plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
            source: "system_trial" | "owner_trial" | "manual" | "stripe" | "admin";
            startedAt: number;
            endsAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "plan" | "source" | `plan.${string}` | `source.${string}` | "startedAt" | "endsAt") | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    notifications: {
        document: {
            _id: import("convex/values").GenericId<"notifications">;
            _creationTime: number;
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
        };
        fieldPaths: ("type" | "userId" | "_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "actorUserId" | "title" | "body" | "actionUrl" | "entityType" | "entityId" | "metadata" | "groupKey" | "isRead" | "readAt" | `metadata.${string}`) | "_id";
        indexes: {
            by_user_and_created_at: ["userId", "createdAt", "_creationTime"];
            by_user_and_updated_at: ["userId", "updatedAt", "_creationTime"];
            by_user_and_is_read_and_created_at: ["userId", "isRead", "createdAt", "_creationTime"];
            by_user_and_is_read_and_updated_at: ["userId", "isRead", "updatedAt", "_creationTime"];
            by_user_and_group_key_and_updated_at: ["userId", "groupKey", "updatedAt", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patients: {
        document: {
            _id: import("convex/values").GenericId<"patients">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "address" | "city" | "state" | "postalCode" | "country" | "deletedAt" | "familyId" | "customId" | "fullName" | "dateOfBirth" | "gender" | "isChild" | "photoUrl" | "photoStorageId" | "notes" | "primaryDentistId" | "createdByUserId" | "linkCode" | "linkToken" | "balance" | "totalInvoiced" | "totalPaid" | "totalUnpaid" | "visitCount" | "lastVisitAt" | `gender.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_family: ["familyId", "_creationTime"];
            by_clinic_phone: ["clinicId", "phone", "_creationTime"];
            by_clinic_custom_id: ["clinicId", "customId", "_creationTime"];
            by_clinic_primary_dentist: ["clinicId", "primaryDentistId", "_creationTime"];
            by_clinic_created_by: ["clinicId", "createdByUserId", "_creationTime"];
            by_link_code: ["linkCode", "_creationTime"];
            by_link_token: ["linkToken", "_creationTime"];
            by_user_id: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {
            search_full_name: {
                searchField: "fullName";
                filterFields: "clinicId" | "deletedAt";
            };
        };
        vectorIndexes: {};
    };
    families: {
        document: {
            _id: import("convex/values").GenericId<"families">;
            _creationTime: number;
            name?: string | undefined;
            deletedAt?: number | undefined;
            color?: string | undefined;
            headPatientId?: import("convex/values").GenericId<"patients"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "color" | "headPatientId") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_head: ["clinicId", "headPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    allergies: {
        document: {
            _id: import("convex/values").GenericId<"allergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            description?: string | undefined;
            dangerLevel?: "danger" | "normal" | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "dangerLevel" | `dangerLevel.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAllergies: {
        document: {
            _id: import("convex/values").GenericId<"patientAllergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            allergyId: import("convex/values").GenericId<"allergies">;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "allergyId") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_allergy: ["patientId", "allergyId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAttachments: {
        document: {
            _id: import("convex/values").GenericId<"patientAttachments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "storageId" | "fileName" | "mimeType" | "sizeBytes" | "uploadedBy") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatments: {
        document: {
            _id: import("convex/values").GenericId<"treatments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "code" | "deletedAt" | "description" | "color" | "price" | "sortOrder" | "isActive") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatmentPlans: {
        document: {
            _id: import("convex/values").GenericId<"treatmentPlans">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_patient_and_status: ["patientId", "status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visits: {
        document: {
            _id: import("convex/values").GenericId<"visits">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "branchId" | "treatmentPlanId" | "dentition" | "scheduledAt" | "endTime" | "patientArrivedAt" | "completedAt" | "noShowAt" | "totalPrice" | `dentition.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_patient_created_at: ["patientId", "createdAt", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_dentist_scheduled_at: ["dentistId", "scheduledAt", "_creationTime"];
            by_clinic_dentist_status: ["clinicId", "dentistId", "status", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitToothTreatments: {
        document: {
            _id: import("convex/values").GenericId<"visitToothTreatments">;
            _creationTime: number;
            priceOverride?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            treatmentId: import("convex/values").GenericId<"treatments">;
            toothNumber: number;
            catalogPrice: number;
            effectivePrice: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "treatmentId" | "toothNumber" | "catalogPrice" | "priceOverride" | "effectivePrice") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_tooth_treatment: ["visitId", "toothNumber", "treatmentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    stockItems: {
        document: {
            _id: import("convex/values").GenericId<"stockItems">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "imageStorageId" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "isActive" | "unit" | "lowStockThreshold" | "assetValue") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitStockItems: {
        document: {
            _id: import("convex/values").GenericId<"visitStockItems">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            quantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "stockItemId" | "quantity") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_and_stock_item: ["visitId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branchStock: {
        document: {
            _id: import("convex/values").GenericId<"branchStock">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            branchId: import("convex/values").GenericId<"branches">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            physicalQuantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "branchId" | "stockItemId" | "physicalQuantity") | "_id";
        indexes: {
            by_branch: ["branchId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_branch_and_stock_item: ["branchId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenseItems: {
        document: {
            _id: import("convex/values").GenericId<"expenseItems">;
            _creationTime: number;
            description?: string | undefined;
            stockItemId?: import("convex/values").GenericId<"stockItems"> | undefined;
            quantity?: number | undefined;
            unitCost?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expenseId: import("convex/values").GenericId<"expenses">;
            totalCost: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "stockItemId" | "quantity" | "expenseId" | "unitCost" | "totalCost") | "_id";
        indexes: {
            by_expense: ["expenseId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    paymentRefunds: {
        document: {
            _id: import("convex/values").GenericId<"paymentRefunds">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            invoiceId: import("convex/values").GenericId<"invoices">;
            amount: number;
            paymentId: import("convex/values").GenericId<"payments">;
            reason: string;
            triggeredByEntity: string;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "invoiceId" | "amount" | "paymentId" | "reason" | "triggeredByEntity") | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_payment: ["paymentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientLedger: {
        document: {
            _id: import("convex/values").GenericId<"patientLedger">;
            _creationTime: number;
            createdBy?: import("convex/values").GenericId<"users"> | undefined;
            type: "payment_credit" | "refund_credit" | "manual_adjustment";
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            amount: number;
            balanceAfter: number;
            refType: string;
            refId: string;
        };
        fieldPaths: ("type" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "amount" | "createdBy" | "balanceAfter" | "refType" | "refId" | `type.${string}`) | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_created_at: ["patientId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptions: {
        document: {
            _id: import("convex/values").GenericId<"prescriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "issuedAt" | "clinicalDiagnosis") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "quantity" | "prescriptionId" | "drugName" | "dosage" | "instructions" | "route" | "frequency" | "duration" | "specialInstructions") | "_id";
        indexes: {
            by_prescription: ["prescriptionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplates: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplates">;
            _creationTime: number;
            deletedAt?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplateMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplateMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "drugName" | "dosage" | "route" | "frequency" | "duration" | "specialInstructions" | "templateId") | "_id";
        indexes: {
            by_template: ["templateId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    exportJobs: {
        document: {
            _id: import("convex/values").GenericId<"exportJobs">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | `status.${string}` | "startedAt" | "entityType" | "storageId" | "fileName" | "branchId" | "createdBy" | "duration" | "format" | "filtersJson" | "search" | "fileSizeBytes" | "rowCount" | "errorMessage" | "finishedAt" | `entityType.${string}` | `duration.${string}` | `format.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_and_entity_type: ["clinicId", "entityType", "_creationTime"];
            by_status: ["status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReports: {
        document: {
            _id: import("convex/values").GenericId<"bugReports">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "title" | "metadata" | `metadata.${string}` | "notionSyncStatus" | "reportedByUserId" | "reportedByName" | "reportedByEmail" | "currentUrl" | "userAgent" | "recordedAt" | "durationMs" | "eventCount" | "replayStorageId" | "replayContentType" | "replaySizeBytes" | "notionPageId" | "notionPageUrl" | "notionSyncedAt" | "notionLastAttemptAt" | "notionSyncAttempts" | "notionSyncError") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_reported_by_user_and_created_at: ["reportedByUserId", "createdAt", "_creationTime"];
            by_notion_sync_status: ["notionSyncStatus", "_creationTime"];
            by_created_at: ["createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReportReplayBookmarks: {
        document: {
            _id: import("convex/values").GenericId<"bugReportReplayBookmarks">;
            _creationTime: number;
            description?: string | undefined;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            createdByUserId: import("convex/values").GenericId<"users">;
            bugReportId: import("convex/values").GenericId<"bugReports">;
            offsetMs: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "description" | "title" | "createdByUserId" | "bugReportId" | "offsetMs") | "_id";
        indexes: {
            by_bug_report_and_created_at: ["bugReportId", "createdAt", "_creationTime"];
            by_clinic_and_bug_report: ["clinicId", "bugReportId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    savedFilters: {
        document: {
            _id: import("convex/values").GenericId<"savedFilters">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            feature: string;
            filterData: any;
        };
        fieldPaths: ("userId" | "_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "feature" | "filterData" | `filterData.${string}`) | "_id";
        indexes: {
            by_user_and_clinic_and_feature: ["userId", "clinicId", "feature", "_creationTime"];
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authAccounts: {
        document: {
            _id: import("convex/values").GenericId<"authAccounts">;
            _creationTime: number;
            secret?: string | undefined | undefined;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            userId: import("convex/values").GenericId<"users">;
            provider: string;
            providerAccountId: string;
        };
        fieldPaths: "_id" | ("userId" | "_creationTime" | "secret" | "provider" | "providerAccountId" | "emailVerified" | "phoneVerified");
        indexes: {
            userIdAndProvider: ["userId", "provider", "_creationTime"];
            providerAndAccountId: ["provider", "providerAccountId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRefreshTokens: {
        document: {
            _id: import("convex/values").GenericId<"authRefreshTokens">;
            _creationTime: number;
            firstUsedTime?: number | undefined | undefined;
            parentRefreshTokenId?: import("convex/values").GenericId<"authRefreshTokens"> | undefined;
            expirationTime: number;
            sessionId: import("convex/values").GenericId<"authSessions">;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "sessionId" | "firstUsedTime" | "parentRefreshTokenId");
        indexes: {
            sessionId: ["sessionId", "_creationTime"];
            sessionIdAndParentRefreshTokenId: ["sessionId", "parentRefreshTokenId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerificationCodes: {
        document: {
            _id: import("convex/values").GenericId<"authVerificationCodes">;
            _creationTime: number;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            verifier?: string | undefined | undefined;
            expirationTime: number;
            provider: string;
            accountId: import("convex/values").GenericId<"authAccounts">;
            code: string;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "code" | "provider" | "emailVerified" | "phoneVerified" | "accountId" | "verifier");
        indexes: {
            accountId: ["accountId", "_creationTime"];
            code: ["code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerifiers: {
        document: {
            _id: import("convex/values").GenericId<"authVerifiers">;
            _creationTime: number;
            sessionId?: import("convex/values").GenericId<"authSessions"> | undefined;
            signature?: string | undefined | undefined;
        };
        fieldPaths: "_id" | ("_creationTime" | "sessionId" | "signature");
        indexes: {
            signature: ["signature", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRateLimits: {
        document: {
            _id: import("convex/values").GenericId<"authRateLimits">;
            _creationTime: number;
            identifier: string;
            lastAttemptTime: number;
            attemptsLeft: number;
        };
        fieldPaths: "_id" | ("_creationTime" | "identifier" | "lastAttemptTime" | "attemptsLeft");
        indexes: {
            identifier: ["identifier", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
}>, "public", object>;
export declare const activeClinicMutation: import("convex-helpers/server/customFunctions").CustomBuilder<"mutation", {}, {
    memberId: Id<"clinicMembers">;
    roleId: Id<"roles">;
    roleName: string;
    isOwner: boolean;
    permissions: ReadonlySet<string>;
    dentistId: Id<"dentists"> | null;
    commissionRate: number | null;
    clinicId: import("convex/values").GenericId<"clinics">;
    userId: Id<"users">;
    currentUser: Doc<"users">;
}, {}, import("convex/server").GenericMutationCtx<{
    payments: {
        document: {
            _id: import("convex/values").GenericId<"payments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "notes" | "patientId" | "method" | "invoiceId" | "paidByPatientId" | "paidByPatientNameSnapshot" | "amount" | "effectiveAmount" | "paidAt" | "createdBy" | `method.${string}`) | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_clinic_paid_at: ["clinicId", "paidAt", "_creationTime"];
            by_paid_by_patient: ["paidByPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invoices: {
        document: {
            _id: import("convex/values").GenericId<"invoices">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "treatmentPlanId" | "visitId" | "totalAmount" | "invoiceNumber" | "billingPatientId" | "paidAmount" | "refundedAmount" | "issuedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_number: ["clinicId", "invoiceNumber", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_visit: ["visitId", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenses: {
        document: {
            _id: import("convex/values").GenericId<"expenses">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            branchId?: import("convex/values").GenericId<"branches"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            category: "other" | "stock_purchase";
            totalAmount: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "title" | "notes" | "branchId" | "category" | "totalAmount" | `category.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_clinic_and_category: ["clinicId", "category", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    users: {
        document: {
            _id: import("convex/values").GenericId<"users">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "image" | "imageStorageId" | "email" | "emailVerificationTime" | "phone" | "phoneVerificationTime" | "isAnonymous" | "isSuperAdmin" | "firstName" | "lastName" | "activeClinicId" | "lastSeenAt" | "archivedAt" | "archivedByUserId" | "archiveReason") | "_id";
        indexes: {
            email: ["email", "_creationTime"];
            by_archived_at: ["archivedAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinics: {
        document: {
            _id: import("convex/values").GenericId<"clinics">;
            _creationTime: number;
            logo?: string | undefined;
            logoStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
            nextInvoiceNumber?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            slug: string;
            currency: string;
            ownerId: import("convex/values").GenericId<"users">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "slug" | "logo" | "logoStorageId" | "currency" | "ownerId" | "nextInvoiceNumber") | "_id";
        indexes: {
            by_slug: ["slug", "_creationTime"];
            by_owner: ["ownerId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authSessions: {
        document: {
            _id: import("convex/values").GenericId<"authSessions">;
            _creationTime: number;
            impersonatedByUserId?: import("convex/values").GenericId<"users"> | undefined;
            impersonatedActiveClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
            impersonationStartedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            expirationTime: number;
        };
        fieldPaths: ("userId" | "expirationTime" | "impersonatedByUserId" | "impersonatedActiveClinicId" | "impersonationStartedAt" | "_creationTime") | "_id";
        indexes: {
            userId: ["userId", "_creationTime"];
            by_impersonated_by: ["impersonatedByUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    waitlistApplications: {
        document: {
            _id: import("convex/values").GenericId<"waitlistApplications">;
            _creationTime: number;
            firstName?: string | undefined;
            lastName?: string | undefined;
            email: string;
            createdAt: number;
            updatedAt: number;
        };
        fieldPaths: ("_creationTime" | "email" | "firstName" | "lastName" | "createdAt" | "updatedAt") | "_id";
        indexes: {
            by_email: ["email", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    adminImpersonationTickets: {
        document: {
            _id: import("convex/values").GenericId<"adminImpersonationTickets">;
            _creationTime: number;
            usedAt?: number | undefined;
            createdAt: number;
            ticketHash: string;
            adminUserId: import("convex/values").GenericId<"users">;
            targetUserId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "ticketHash" | "adminUserId" | "targetUserId" | "clinicId" | "expiresAt" | "usedAt") | "_id";
        indexes: {
            by_ticket_hash: ["ticketHash", "_creationTime"];
            by_admin: ["adminUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    userPreferences: {
        document: {
            _id: import("convex/values").GenericId<"userPreferences">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "language" | "primaryColor" | "foregroundOverride" | "fontSize" | "theme" | "starredColors" | "sidebar" | "sidebarLastOpen" | "hideNumbers" | "openCommandPaletteOnType" | "reduceMotion" | "unsavedChangesBehaviour" | "calendarZoom" | "useVisits" | "alwaysShowNumpad" | "calendarView" | "calendarRangeDays" | "calendarTimeZone" | "calendarTimeZoneMode" | "tablePreferences" | `language.${string}` | `foregroundOverride.${string}` | `fontSize.${string}` | `theme.${string}` | `sidebar.${string}` | `unsavedChangesBehaviour.${string}` | `calendarView.${string}` | `calendarRangeDays.${string}` | `calendarTimeZoneMode.${string}` | `tablePreferences.${string}`) | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branches: {
        document: {
            _id: import("convex/values").GenericId<"branches">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "publicId" | "code" | "address" | "city" | "state" | "postalCode" | "country" | "isMain" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_public_id: ["publicId", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    roles: {
        document: {
            _id: import("convex/values").GenericId<"roles">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            clinicId: import("convex/values").GenericId<"clinics"> | null;
            isSystem: boolean;
        };
        fieldPaths: ("_creationTime" | "name" | "clinicId" | "description" | "isSystem") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_name_and_clinic: ["name", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicMembers: {
        document: {
            _id: import("convex/values").GenericId<"clinicMembers">;
            _creationTime: number;
            deletedAt?: number | undefined;
            status?: "active" | "pending" | undefined;
            invitedBy?: import("convex/values").GenericId<"users"> | undefined;
            invitedAt?: number | undefined;
            acceptedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            roleId: import("convex/values").GenericId<"roles">;
            joinedAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "clinicId" | "deletedAt" | "roleId" | "status" | "invitedBy" | "invitedAt" | "acceptedAt" | "joinedAt") | "_id";
        indexes: {
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    permissions: {
        document: {
            _id: import("convex/values").GenericId<"permissions">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            resource: string;
            action: string;
        };
        fieldPaths: ("_creationTime" | "name" | "resource" | "action" | "description") | "_id";
        indexes: {
            by_name: ["name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    rolePermissions: {
        document: {
            _id: import("convex/values").GenericId<"rolePermissions">;
            _creationTime: number;
            roleId: import("convex/values").GenericId<"roles">;
            permissionId: import("convex/values").GenericId<"permissions">;
        };
        fieldPaths: ("_creationTime" | "roleId" | "permissionId") | "_id";
        indexes: {
            by_role: ["roleId", "_creationTime"];
            by_role_and_permission: ["roleId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    memberPermissionOverrides: {
        document: {
            _id: import("convex/values").GenericId<"memberPermissionOverrides">;
            _creationTime: number;
            permissionId: import("convex/values").GenericId<"permissions">;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            effect: "grant" | "revoke";
        };
        fieldPaths: ("_creationTime" | "permissionId" | "memberId" | "effect") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_member_and_permission: ["memberId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    dentists: {
        document: {
            _id: import("convex/values").GenericId<"dentists">;
            _creationTime: number;
            deletedAt?: number | undefined;
            licenseNumber?: string | undefined;
            specialization?: string | undefined;
            createdAt: number;
            updatedAt: number;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            color: string;
            commissionRate: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "deletedAt" | "memberId" | "licenseNumber" | "specialization" | "color" | "commissionRate") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invitations: {
        document: {
            _id: import("convex/values").GenericId<"invitations">;
            _creationTime: number;
            email: string;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
            roleId: import("convex/values").GenericId<"roles">;
            status: "pending" | "accepted" | "declined" | "expired" | "revoked";
            inviterId: import("convex/values").GenericId<"users">;
            tokenHash: string;
        };
        fieldPaths: ("_creationTime" | "email" | "createdAt" | "clinicId" | "expiresAt" | "roleId" | "status" | "inviterId" | "tokenHash") | "_id";
        indexes: {
            by_clinic_and_status: ["clinicId", "status", "_creationTime"];
            by_email: ["email", "_creationTime"];
            by_token: ["tokenHash", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicSubscriptions: {
        document: {
            _id: import("convex/values").GenericId<"clinicSubscriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | "plan" | "source" | "version" | "cancelAtPeriodEnd" | "stripeSubscriptionId" | "trialStartedAt" | "trialEndsAt" | "periodEndsAt" | "gracePeriodEndsAt" | "transitionKind" | "scheduledTransitionId" | "trialConsumedPlans" | "lastTransitionAt" | "deactivatedAt" | `status.${string}` | `plan.${string}` | `source.${string}` | `transitionKind.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    accountTrials: {
        document: {
            _id: import("convex/values").GenericId<"accountTrials">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            updatedAt: number;
            plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
            source: "system_trial" | "owner_trial" | "manual" | "stripe" | "admin";
            startedAt: number;
            endsAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "plan" | "source" | `plan.${string}` | `source.${string}` | "startedAt" | "endsAt") | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    notifications: {
        document: {
            _id: import("convex/values").GenericId<"notifications">;
            _creationTime: number;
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
        };
        fieldPaths: ("type" | "userId" | "_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "actorUserId" | "title" | "body" | "actionUrl" | "entityType" | "entityId" | "metadata" | "groupKey" | "isRead" | "readAt" | `metadata.${string}`) | "_id";
        indexes: {
            by_user_and_created_at: ["userId", "createdAt", "_creationTime"];
            by_user_and_updated_at: ["userId", "updatedAt", "_creationTime"];
            by_user_and_is_read_and_created_at: ["userId", "isRead", "createdAt", "_creationTime"];
            by_user_and_is_read_and_updated_at: ["userId", "isRead", "updatedAt", "_creationTime"];
            by_user_and_group_key_and_updated_at: ["userId", "groupKey", "updatedAt", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patients: {
        document: {
            _id: import("convex/values").GenericId<"patients">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "address" | "city" | "state" | "postalCode" | "country" | "deletedAt" | "familyId" | "customId" | "fullName" | "dateOfBirth" | "gender" | "isChild" | "photoUrl" | "photoStorageId" | "notes" | "primaryDentistId" | "createdByUserId" | "linkCode" | "linkToken" | "balance" | "totalInvoiced" | "totalPaid" | "totalUnpaid" | "visitCount" | "lastVisitAt" | `gender.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_family: ["familyId", "_creationTime"];
            by_clinic_phone: ["clinicId", "phone", "_creationTime"];
            by_clinic_custom_id: ["clinicId", "customId", "_creationTime"];
            by_clinic_primary_dentist: ["clinicId", "primaryDentistId", "_creationTime"];
            by_clinic_created_by: ["clinicId", "createdByUserId", "_creationTime"];
            by_link_code: ["linkCode", "_creationTime"];
            by_link_token: ["linkToken", "_creationTime"];
            by_user_id: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {
            search_full_name: {
                searchField: "fullName";
                filterFields: "clinicId" | "deletedAt";
            };
        };
        vectorIndexes: {};
    };
    families: {
        document: {
            _id: import("convex/values").GenericId<"families">;
            _creationTime: number;
            name?: string | undefined;
            deletedAt?: number | undefined;
            color?: string | undefined;
            headPatientId?: import("convex/values").GenericId<"patients"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "color" | "headPatientId") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_head: ["clinicId", "headPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    allergies: {
        document: {
            _id: import("convex/values").GenericId<"allergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            description?: string | undefined;
            dangerLevel?: "danger" | "normal" | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "dangerLevel" | `dangerLevel.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAllergies: {
        document: {
            _id: import("convex/values").GenericId<"patientAllergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            allergyId: import("convex/values").GenericId<"allergies">;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "allergyId") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_allergy: ["patientId", "allergyId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAttachments: {
        document: {
            _id: import("convex/values").GenericId<"patientAttachments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "storageId" | "fileName" | "mimeType" | "sizeBytes" | "uploadedBy") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatments: {
        document: {
            _id: import("convex/values").GenericId<"treatments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "code" | "deletedAt" | "description" | "color" | "price" | "sortOrder" | "isActive") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatmentPlans: {
        document: {
            _id: import("convex/values").GenericId<"treatmentPlans">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_patient_and_status: ["patientId", "status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visits: {
        document: {
            _id: import("convex/values").GenericId<"visits">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "branchId" | "treatmentPlanId" | "dentition" | "scheduledAt" | "endTime" | "patientArrivedAt" | "completedAt" | "noShowAt" | "totalPrice" | `dentition.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_patient_created_at: ["patientId", "createdAt", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_dentist_scheduled_at: ["dentistId", "scheduledAt", "_creationTime"];
            by_clinic_dentist_status: ["clinicId", "dentistId", "status", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitToothTreatments: {
        document: {
            _id: import("convex/values").GenericId<"visitToothTreatments">;
            _creationTime: number;
            priceOverride?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            treatmentId: import("convex/values").GenericId<"treatments">;
            toothNumber: number;
            catalogPrice: number;
            effectivePrice: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "treatmentId" | "toothNumber" | "catalogPrice" | "priceOverride" | "effectivePrice") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_tooth_treatment: ["visitId", "toothNumber", "treatmentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    stockItems: {
        document: {
            _id: import("convex/values").GenericId<"stockItems">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "imageStorageId" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "isActive" | "unit" | "lowStockThreshold" | "assetValue") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitStockItems: {
        document: {
            _id: import("convex/values").GenericId<"visitStockItems">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            quantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "stockItemId" | "quantity") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_and_stock_item: ["visitId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branchStock: {
        document: {
            _id: import("convex/values").GenericId<"branchStock">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            branchId: import("convex/values").GenericId<"branches">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            physicalQuantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "branchId" | "stockItemId" | "physicalQuantity") | "_id";
        indexes: {
            by_branch: ["branchId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_branch_and_stock_item: ["branchId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenseItems: {
        document: {
            _id: import("convex/values").GenericId<"expenseItems">;
            _creationTime: number;
            description?: string | undefined;
            stockItemId?: import("convex/values").GenericId<"stockItems"> | undefined;
            quantity?: number | undefined;
            unitCost?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expenseId: import("convex/values").GenericId<"expenses">;
            totalCost: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "stockItemId" | "quantity" | "expenseId" | "unitCost" | "totalCost") | "_id";
        indexes: {
            by_expense: ["expenseId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    paymentRefunds: {
        document: {
            _id: import("convex/values").GenericId<"paymentRefunds">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            invoiceId: import("convex/values").GenericId<"invoices">;
            amount: number;
            paymentId: import("convex/values").GenericId<"payments">;
            reason: string;
            triggeredByEntity: string;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "invoiceId" | "amount" | "paymentId" | "reason" | "triggeredByEntity") | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_payment: ["paymentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientLedger: {
        document: {
            _id: import("convex/values").GenericId<"patientLedger">;
            _creationTime: number;
            createdBy?: import("convex/values").GenericId<"users"> | undefined;
            type: "payment_credit" | "refund_credit" | "manual_adjustment";
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            amount: number;
            balanceAfter: number;
            refType: string;
            refId: string;
        };
        fieldPaths: ("type" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "amount" | "createdBy" | "balanceAfter" | "refType" | "refId" | `type.${string}`) | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_created_at: ["patientId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptions: {
        document: {
            _id: import("convex/values").GenericId<"prescriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "issuedAt" | "clinicalDiagnosis") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "quantity" | "prescriptionId" | "drugName" | "dosage" | "instructions" | "route" | "frequency" | "duration" | "specialInstructions") | "_id";
        indexes: {
            by_prescription: ["prescriptionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplates: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplates">;
            _creationTime: number;
            deletedAt?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplateMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplateMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "drugName" | "dosage" | "route" | "frequency" | "duration" | "specialInstructions" | "templateId") | "_id";
        indexes: {
            by_template: ["templateId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    exportJobs: {
        document: {
            _id: import("convex/values").GenericId<"exportJobs">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | `status.${string}` | "startedAt" | "entityType" | "storageId" | "fileName" | "branchId" | "createdBy" | "duration" | "format" | "filtersJson" | "search" | "fileSizeBytes" | "rowCount" | "errorMessage" | "finishedAt" | `entityType.${string}` | `duration.${string}` | `format.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_and_entity_type: ["clinicId", "entityType", "_creationTime"];
            by_status: ["status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReports: {
        document: {
            _id: import("convex/values").GenericId<"bugReports">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "title" | "metadata" | `metadata.${string}` | "notionSyncStatus" | "reportedByUserId" | "reportedByName" | "reportedByEmail" | "currentUrl" | "userAgent" | "recordedAt" | "durationMs" | "eventCount" | "replayStorageId" | "replayContentType" | "replaySizeBytes" | "notionPageId" | "notionPageUrl" | "notionSyncedAt" | "notionLastAttemptAt" | "notionSyncAttempts" | "notionSyncError") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_reported_by_user_and_created_at: ["reportedByUserId", "createdAt", "_creationTime"];
            by_notion_sync_status: ["notionSyncStatus", "_creationTime"];
            by_created_at: ["createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReportReplayBookmarks: {
        document: {
            _id: import("convex/values").GenericId<"bugReportReplayBookmarks">;
            _creationTime: number;
            description?: string | undefined;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            createdByUserId: import("convex/values").GenericId<"users">;
            bugReportId: import("convex/values").GenericId<"bugReports">;
            offsetMs: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "description" | "title" | "createdByUserId" | "bugReportId" | "offsetMs") | "_id";
        indexes: {
            by_bug_report_and_created_at: ["bugReportId", "createdAt", "_creationTime"];
            by_clinic_and_bug_report: ["clinicId", "bugReportId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    savedFilters: {
        document: {
            _id: import("convex/values").GenericId<"savedFilters">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            feature: string;
            filterData: any;
        };
        fieldPaths: ("userId" | "_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "feature" | "filterData" | `filterData.${string}`) | "_id";
        indexes: {
            by_user_and_clinic_and_feature: ["userId", "clinicId", "feature", "_creationTime"];
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authAccounts: {
        document: {
            _id: import("convex/values").GenericId<"authAccounts">;
            _creationTime: number;
            secret?: string | undefined | undefined;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            userId: import("convex/values").GenericId<"users">;
            provider: string;
            providerAccountId: string;
        };
        fieldPaths: "_id" | ("userId" | "_creationTime" | "secret" | "provider" | "providerAccountId" | "emailVerified" | "phoneVerified");
        indexes: {
            userIdAndProvider: ["userId", "provider", "_creationTime"];
            providerAndAccountId: ["provider", "providerAccountId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRefreshTokens: {
        document: {
            _id: import("convex/values").GenericId<"authRefreshTokens">;
            _creationTime: number;
            firstUsedTime?: number | undefined | undefined;
            parentRefreshTokenId?: import("convex/values").GenericId<"authRefreshTokens"> | undefined;
            expirationTime: number;
            sessionId: import("convex/values").GenericId<"authSessions">;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "sessionId" | "firstUsedTime" | "parentRefreshTokenId");
        indexes: {
            sessionId: ["sessionId", "_creationTime"];
            sessionIdAndParentRefreshTokenId: ["sessionId", "parentRefreshTokenId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerificationCodes: {
        document: {
            _id: import("convex/values").GenericId<"authVerificationCodes">;
            _creationTime: number;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            verifier?: string | undefined | undefined;
            expirationTime: number;
            provider: string;
            accountId: import("convex/values").GenericId<"authAccounts">;
            code: string;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "code" | "provider" | "emailVerified" | "phoneVerified" | "accountId" | "verifier");
        indexes: {
            accountId: ["accountId", "_creationTime"];
            code: ["code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerifiers: {
        document: {
            _id: import("convex/values").GenericId<"authVerifiers">;
            _creationTime: number;
            sessionId?: import("convex/values").GenericId<"authSessions"> | undefined;
            signature?: string | undefined | undefined;
        };
        fieldPaths: "_id" | ("_creationTime" | "sessionId" | "signature");
        indexes: {
            signature: ["signature", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRateLimits: {
        document: {
            _id: import("convex/values").GenericId<"authRateLimits">;
            _creationTime: number;
            identifier: string;
            lastAttemptTime: number;
            attemptsLeft: number;
        };
        fieldPaths: "_id" | ("_creationTime" | "identifier" | "lastAttemptTime" | "attemptsLeft");
        indexes: {
            identifier: ["identifier", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
}>, "public", object>;
export declare const clinicQuery: import("convex-helpers/server/customFunctions").CustomBuilder<"query", {
    clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics"> | undefined, "optional">;
}, {
    memberId: Id<"clinicMembers">;
    roleId: Id<"roles">;
    roleName: string;
    isOwner: boolean;
    permissions: ReadonlySet<string>;
    dentistId: Id<"dentists"> | null;
    commissionRate: number | null;
    clinicId: import("convex/values").GenericId<"clinics">;
    userId: Id<"users">;
    currentUser: Doc<"users">;
}, {}, import("convex/server").GenericQueryCtx<{
    payments: {
        document: {
            _id: import("convex/values").GenericId<"payments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "notes" | "patientId" | "method" | "invoiceId" | "paidByPatientId" | "paidByPatientNameSnapshot" | "amount" | "effectiveAmount" | "paidAt" | "createdBy" | `method.${string}`) | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_clinic_paid_at: ["clinicId", "paidAt", "_creationTime"];
            by_paid_by_patient: ["paidByPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invoices: {
        document: {
            _id: import("convex/values").GenericId<"invoices">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "treatmentPlanId" | "visitId" | "totalAmount" | "invoiceNumber" | "billingPatientId" | "paidAmount" | "refundedAmount" | "issuedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_number: ["clinicId", "invoiceNumber", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_visit: ["visitId", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenses: {
        document: {
            _id: import("convex/values").GenericId<"expenses">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            branchId?: import("convex/values").GenericId<"branches"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            category: "other" | "stock_purchase";
            totalAmount: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "title" | "notes" | "branchId" | "category" | "totalAmount" | `category.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_clinic_and_category: ["clinicId", "category", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    users: {
        document: {
            _id: import("convex/values").GenericId<"users">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "image" | "imageStorageId" | "email" | "emailVerificationTime" | "phone" | "phoneVerificationTime" | "isAnonymous" | "isSuperAdmin" | "firstName" | "lastName" | "activeClinicId" | "lastSeenAt" | "archivedAt" | "archivedByUserId" | "archiveReason") | "_id";
        indexes: {
            email: ["email", "_creationTime"];
            by_archived_at: ["archivedAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinics: {
        document: {
            _id: import("convex/values").GenericId<"clinics">;
            _creationTime: number;
            logo?: string | undefined;
            logoStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
            nextInvoiceNumber?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            slug: string;
            currency: string;
            ownerId: import("convex/values").GenericId<"users">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "slug" | "logo" | "logoStorageId" | "currency" | "ownerId" | "nextInvoiceNumber") | "_id";
        indexes: {
            by_slug: ["slug", "_creationTime"];
            by_owner: ["ownerId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authSessions: {
        document: {
            _id: import("convex/values").GenericId<"authSessions">;
            _creationTime: number;
            impersonatedByUserId?: import("convex/values").GenericId<"users"> | undefined;
            impersonatedActiveClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
            impersonationStartedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            expirationTime: number;
        };
        fieldPaths: ("userId" | "expirationTime" | "impersonatedByUserId" | "impersonatedActiveClinicId" | "impersonationStartedAt" | "_creationTime") | "_id";
        indexes: {
            userId: ["userId", "_creationTime"];
            by_impersonated_by: ["impersonatedByUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    waitlistApplications: {
        document: {
            _id: import("convex/values").GenericId<"waitlistApplications">;
            _creationTime: number;
            firstName?: string | undefined;
            lastName?: string | undefined;
            email: string;
            createdAt: number;
            updatedAt: number;
        };
        fieldPaths: ("_creationTime" | "email" | "firstName" | "lastName" | "createdAt" | "updatedAt") | "_id";
        indexes: {
            by_email: ["email", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    adminImpersonationTickets: {
        document: {
            _id: import("convex/values").GenericId<"adminImpersonationTickets">;
            _creationTime: number;
            usedAt?: number | undefined;
            createdAt: number;
            ticketHash: string;
            adminUserId: import("convex/values").GenericId<"users">;
            targetUserId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "ticketHash" | "adminUserId" | "targetUserId" | "clinicId" | "expiresAt" | "usedAt") | "_id";
        indexes: {
            by_ticket_hash: ["ticketHash", "_creationTime"];
            by_admin: ["adminUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    userPreferences: {
        document: {
            _id: import("convex/values").GenericId<"userPreferences">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "language" | "primaryColor" | "foregroundOverride" | "fontSize" | "theme" | "starredColors" | "sidebar" | "sidebarLastOpen" | "hideNumbers" | "openCommandPaletteOnType" | "reduceMotion" | "unsavedChangesBehaviour" | "calendarZoom" | "useVisits" | "alwaysShowNumpad" | "calendarView" | "calendarRangeDays" | "calendarTimeZone" | "calendarTimeZoneMode" | "tablePreferences" | `language.${string}` | `foregroundOverride.${string}` | `fontSize.${string}` | `theme.${string}` | `sidebar.${string}` | `unsavedChangesBehaviour.${string}` | `calendarView.${string}` | `calendarRangeDays.${string}` | `calendarTimeZoneMode.${string}` | `tablePreferences.${string}`) | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branches: {
        document: {
            _id: import("convex/values").GenericId<"branches">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "publicId" | "code" | "address" | "city" | "state" | "postalCode" | "country" | "isMain" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_public_id: ["publicId", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    roles: {
        document: {
            _id: import("convex/values").GenericId<"roles">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            clinicId: import("convex/values").GenericId<"clinics"> | null;
            isSystem: boolean;
        };
        fieldPaths: ("_creationTime" | "name" | "clinicId" | "description" | "isSystem") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_name_and_clinic: ["name", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicMembers: {
        document: {
            _id: import("convex/values").GenericId<"clinicMembers">;
            _creationTime: number;
            deletedAt?: number | undefined;
            status?: "active" | "pending" | undefined;
            invitedBy?: import("convex/values").GenericId<"users"> | undefined;
            invitedAt?: number | undefined;
            acceptedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            roleId: import("convex/values").GenericId<"roles">;
            joinedAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "clinicId" | "deletedAt" | "roleId" | "status" | "invitedBy" | "invitedAt" | "acceptedAt" | "joinedAt") | "_id";
        indexes: {
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    permissions: {
        document: {
            _id: import("convex/values").GenericId<"permissions">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            resource: string;
            action: string;
        };
        fieldPaths: ("_creationTime" | "name" | "resource" | "action" | "description") | "_id";
        indexes: {
            by_name: ["name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    rolePermissions: {
        document: {
            _id: import("convex/values").GenericId<"rolePermissions">;
            _creationTime: number;
            roleId: import("convex/values").GenericId<"roles">;
            permissionId: import("convex/values").GenericId<"permissions">;
        };
        fieldPaths: ("_creationTime" | "roleId" | "permissionId") | "_id";
        indexes: {
            by_role: ["roleId", "_creationTime"];
            by_role_and_permission: ["roleId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    memberPermissionOverrides: {
        document: {
            _id: import("convex/values").GenericId<"memberPermissionOverrides">;
            _creationTime: number;
            permissionId: import("convex/values").GenericId<"permissions">;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            effect: "grant" | "revoke";
        };
        fieldPaths: ("_creationTime" | "permissionId" | "memberId" | "effect") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_member_and_permission: ["memberId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    dentists: {
        document: {
            _id: import("convex/values").GenericId<"dentists">;
            _creationTime: number;
            deletedAt?: number | undefined;
            licenseNumber?: string | undefined;
            specialization?: string | undefined;
            createdAt: number;
            updatedAt: number;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            color: string;
            commissionRate: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "deletedAt" | "memberId" | "licenseNumber" | "specialization" | "color" | "commissionRate") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invitations: {
        document: {
            _id: import("convex/values").GenericId<"invitations">;
            _creationTime: number;
            email: string;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
            roleId: import("convex/values").GenericId<"roles">;
            status: "pending" | "accepted" | "declined" | "expired" | "revoked";
            inviterId: import("convex/values").GenericId<"users">;
            tokenHash: string;
        };
        fieldPaths: ("_creationTime" | "email" | "createdAt" | "clinicId" | "expiresAt" | "roleId" | "status" | "inviterId" | "tokenHash") | "_id";
        indexes: {
            by_clinic_and_status: ["clinicId", "status", "_creationTime"];
            by_email: ["email", "_creationTime"];
            by_token: ["tokenHash", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicSubscriptions: {
        document: {
            _id: import("convex/values").GenericId<"clinicSubscriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | "plan" | "source" | "version" | "cancelAtPeriodEnd" | "stripeSubscriptionId" | "trialStartedAt" | "trialEndsAt" | "periodEndsAt" | "gracePeriodEndsAt" | "transitionKind" | "scheduledTransitionId" | "trialConsumedPlans" | "lastTransitionAt" | "deactivatedAt" | `status.${string}` | `plan.${string}` | `source.${string}` | `transitionKind.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    accountTrials: {
        document: {
            _id: import("convex/values").GenericId<"accountTrials">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            updatedAt: number;
            plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
            source: "system_trial" | "owner_trial" | "manual" | "stripe" | "admin";
            startedAt: number;
            endsAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "plan" | "source" | `plan.${string}` | `source.${string}` | "startedAt" | "endsAt") | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    notifications: {
        document: {
            _id: import("convex/values").GenericId<"notifications">;
            _creationTime: number;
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
        };
        fieldPaths: ("type" | "userId" | "_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "actorUserId" | "title" | "body" | "actionUrl" | "entityType" | "entityId" | "metadata" | "groupKey" | "isRead" | "readAt" | `metadata.${string}`) | "_id";
        indexes: {
            by_user_and_created_at: ["userId", "createdAt", "_creationTime"];
            by_user_and_updated_at: ["userId", "updatedAt", "_creationTime"];
            by_user_and_is_read_and_created_at: ["userId", "isRead", "createdAt", "_creationTime"];
            by_user_and_is_read_and_updated_at: ["userId", "isRead", "updatedAt", "_creationTime"];
            by_user_and_group_key_and_updated_at: ["userId", "groupKey", "updatedAt", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patients: {
        document: {
            _id: import("convex/values").GenericId<"patients">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "address" | "city" | "state" | "postalCode" | "country" | "deletedAt" | "familyId" | "customId" | "fullName" | "dateOfBirth" | "gender" | "isChild" | "photoUrl" | "photoStorageId" | "notes" | "primaryDentistId" | "createdByUserId" | "linkCode" | "linkToken" | "balance" | "totalInvoiced" | "totalPaid" | "totalUnpaid" | "visitCount" | "lastVisitAt" | `gender.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_family: ["familyId", "_creationTime"];
            by_clinic_phone: ["clinicId", "phone", "_creationTime"];
            by_clinic_custom_id: ["clinicId", "customId", "_creationTime"];
            by_clinic_primary_dentist: ["clinicId", "primaryDentistId", "_creationTime"];
            by_clinic_created_by: ["clinicId", "createdByUserId", "_creationTime"];
            by_link_code: ["linkCode", "_creationTime"];
            by_link_token: ["linkToken", "_creationTime"];
            by_user_id: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {
            search_full_name: {
                searchField: "fullName";
                filterFields: "clinicId" | "deletedAt";
            };
        };
        vectorIndexes: {};
    };
    families: {
        document: {
            _id: import("convex/values").GenericId<"families">;
            _creationTime: number;
            name?: string | undefined;
            deletedAt?: number | undefined;
            color?: string | undefined;
            headPatientId?: import("convex/values").GenericId<"patients"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "color" | "headPatientId") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_head: ["clinicId", "headPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    allergies: {
        document: {
            _id: import("convex/values").GenericId<"allergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            description?: string | undefined;
            dangerLevel?: "danger" | "normal" | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "dangerLevel" | `dangerLevel.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAllergies: {
        document: {
            _id: import("convex/values").GenericId<"patientAllergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            allergyId: import("convex/values").GenericId<"allergies">;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "allergyId") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_allergy: ["patientId", "allergyId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAttachments: {
        document: {
            _id: import("convex/values").GenericId<"patientAttachments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "storageId" | "fileName" | "mimeType" | "sizeBytes" | "uploadedBy") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatments: {
        document: {
            _id: import("convex/values").GenericId<"treatments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "code" | "deletedAt" | "description" | "color" | "price" | "sortOrder" | "isActive") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatmentPlans: {
        document: {
            _id: import("convex/values").GenericId<"treatmentPlans">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_patient_and_status: ["patientId", "status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visits: {
        document: {
            _id: import("convex/values").GenericId<"visits">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "branchId" | "treatmentPlanId" | "dentition" | "scheduledAt" | "endTime" | "patientArrivedAt" | "completedAt" | "noShowAt" | "totalPrice" | `dentition.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_patient_created_at: ["patientId", "createdAt", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_dentist_scheduled_at: ["dentistId", "scheduledAt", "_creationTime"];
            by_clinic_dentist_status: ["clinicId", "dentistId", "status", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitToothTreatments: {
        document: {
            _id: import("convex/values").GenericId<"visitToothTreatments">;
            _creationTime: number;
            priceOverride?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            treatmentId: import("convex/values").GenericId<"treatments">;
            toothNumber: number;
            catalogPrice: number;
            effectivePrice: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "treatmentId" | "toothNumber" | "catalogPrice" | "priceOverride" | "effectivePrice") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_tooth_treatment: ["visitId", "toothNumber", "treatmentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    stockItems: {
        document: {
            _id: import("convex/values").GenericId<"stockItems">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "imageStorageId" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "isActive" | "unit" | "lowStockThreshold" | "assetValue") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitStockItems: {
        document: {
            _id: import("convex/values").GenericId<"visitStockItems">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            quantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "stockItemId" | "quantity") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_and_stock_item: ["visitId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branchStock: {
        document: {
            _id: import("convex/values").GenericId<"branchStock">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            branchId: import("convex/values").GenericId<"branches">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            physicalQuantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "branchId" | "stockItemId" | "physicalQuantity") | "_id";
        indexes: {
            by_branch: ["branchId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_branch_and_stock_item: ["branchId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenseItems: {
        document: {
            _id: import("convex/values").GenericId<"expenseItems">;
            _creationTime: number;
            description?: string | undefined;
            stockItemId?: import("convex/values").GenericId<"stockItems"> | undefined;
            quantity?: number | undefined;
            unitCost?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expenseId: import("convex/values").GenericId<"expenses">;
            totalCost: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "stockItemId" | "quantity" | "expenseId" | "unitCost" | "totalCost") | "_id";
        indexes: {
            by_expense: ["expenseId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    paymentRefunds: {
        document: {
            _id: import("convex/values").GenericId<"paymentRefunds">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            invoiceId: import("convex/values").GenericId<"invoices">;
            amount: number;
            paymentId: import("convex/values").GenericId<"payments">;
            reason: string;
            triggeredByEntity: string;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "invoiceId" | "amount" | "paymentId" | "reason" | "triggeredByEntity") | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_payment: ["paymentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientLedger: {
        document: {
            _id: import("convex/values").GenericId<"patientLedger">;
            _creationTime: number;
            createdBy?: import("convex/values").GenericId<"users"> | undefined;
            type: "payment_credit" | "refund_credit" | "manual_adjustment";
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            amount: number;
            balanceAfter: number;
            refType: string;
            refId: string;
        };
        fieldPaths: ("type" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "amount" | "createdBy" | "balanceAfter" | "refType" | "refId" | `type.${string}`) | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_created_at: ["patientId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptions: {
        document: {
            _id: import("convex/values").GenericId<"prescriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "issuedAt" | "clinicalDiagnosis") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "quantity" | "prescriptionId" | "drugName" | "dosage" | "instructions" | "route" | "frequency" | "duration" | "specialInstructions") | "_id";
        indexes: {
            by_prescription: ["prescriptionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplates: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplates">;
            _creationTime: number;
            deletedAt?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplateMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplateMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "drugName" | "dosage" | "route" | "frequency" | "duration" | "specialInstructions" | "templateId") | "_id";
        indexes: {
            by_template: ["templateId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    exportJobs: {
        document: {
            _id: import("convex/values").GenericId<"exportJobs">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | `status.${string}` | "startedAt" | "entityType" | "storageId" | "fileName" | "branchId" | "createdBy" | "duration" | "format" | "filtersJson" | "search" | "fileSizeBytes" | "rowCount" | "errorMessage" | "finishedAt" | `entityType.${string}` | `duration.${string}` | `format.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_and_entity_type: ["clinicId", "entityType", "_creationTime"];
            by_status: ["status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReports: {
        document: {
            _id: import("convex/values").GenericId<"bugReports">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "title" | "metadata" | `metadata.${string}` | "notionSyncStatus" | "reportedByUserId" | "reportedByName" | "reportedByEmail" | "currentUrl" | "userAgent" | "recordedAt" | "durationMs" | "eventCount" | "replayStorageId" | "replayContentType" | "replaySizeBytes" | "notionPageId" | "notionPageUrl" | "notionSyncedAt" | "notionLastAttemptAt" | "notionSyncAttempts" | "notionSyncError") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_reported_by_user_and_created_at: ["reportedByUserId", "createdAt", "_creationTime"];
            by_notion_sync_status: ["notionSyncStatus", "_creationTime"];
            by_created_at: ["createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReportReplayBookmarks: {
        document: {
            _id: import("convex/values").GenericId<"bugReportReplayBookmarks">;
            _creationTime: number;
            description?: string | undefined;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            createdByUserId: import("convex/values").GenericId<"users">;
            bugReportId: import("convex/values").GenericId<"bugReports">;
            offsetMs: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "description" | "title" | "createdByUserId" | "bugReportId" | "offsetMs") | "_id";
        indexes: {
            by_bug_report_and_created_at: ["bugReportId", "createdAt", "_creationTime"];
            by_clinic_and_bug_report: ["clinicId", "bugReportId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    savedFilters: {
        document: {
            _id: import("convex/values").GenericId<"savedFilters">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            feature: string;
            filterData: any;
        };
        fieldPaths: ("userId" | "_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "feature" | "filterData" | `filterData.${string}`) | "_id";
        indexes: {
            by_user_and_clinic_and_feature: ["userId", "clinicId", "feature", "_creationTime"];
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authAccounts: {
        document: {
            _id: import("convex/values").GenericId<"authAccounts">;
            _creationTime: number;
            secret?: string | undefined | undefined;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            userId: import("convex/values").GenericId<"users">;
            provider: string;
            providerAccountId: string;
        };
        fieldPaths: "_id" | ("userId" | "_creationTime" | "secret" | "provider" | "providerAccountId" | "emailVerified" | "phoneVerified");
        indexes: {
            userIdAndProvider: ["userId", "provider", "_creationTime"];
            providerAndAccountId: ["provider", "providerAccountId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRefreshTokens: {
        document: {
            _id: import("convex/values").GenericId<"authRefreshTokens">;
            _creationTime: number;
            firstUsedTime?: number | undefined | undefined;
            parentRefreshTokenId?: import("convex/values").GenericId<"authRefreshTokens"> | undefined;
            expirationTime: number;
            sessionId: import("convex/values").GenericId<"authSessions">;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "sessionId" | "firstUsedTime" | "parentRefreshTokenId");
        indexes: {
            sessionId: ["sessionId", "_creationTime"];
            sessionIdAndParentRefreshTokenId: ["sessionId", "parentRefreshTokenId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerificationCodes: {
        document: {
            _id: import("convex/values").GenericId<"authVerificationCodes">;
            _creationTime: number;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            verifier?: string | undefined | undefined;
            expirationTime: number;
            provider: string;
            accountId: import("convex/values").GenericId<"authAccounts">;
            code: string;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "code" | "provider" | "emailVerified" | "phoneVerified" | "accountId" | "verifier");
        indexes: {
            accountId: ["accountId", "_creationTime"];
            code: ["code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerifiers: {
        document: {
            _id: import("convex/values").GenericId<"authVerifiers">;
            _creationTime: number;
            sessionId?: import("convex/values").GenericId<"authSessions"> | undefined;
            signature?: string | undefined | undefined;
        };
        fieldPaths: "_id" | ("_creationTime" | "sessionId" | "signature");
        indexes: {
            signature: ["signature", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRateLimits: {
        document: {
            _id: import("convex/values").GenericId<"authRateLimits">;
            _creationTime: number;
            identifier: string;
            lastAttemptTime: number;
            attemptsLeft: number;
        };
        fieldPaths: "_id" | ("_creationTime" | "identifier" | "lastAttemptTime" | "attemptsLeft");
        indexes: {
            identifier: ["identifier", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
}>, "public", object>;
export declare const clinicMutation: import("convex-helpers/server/customFunctions").CustomBuilder<"mutation", {
    clinicId: import("convex/values").VId<import("convex/values").GenericId<"clinics"> | undefined, "optional">;
}, {
    memberId: Id<"clinicMembers">;
    roleId: Id<"roles">;
    roleName: string;
    isOwner: boolean;
    permissions: ReadonlySet<string>;
    dentistId: Id<"dentists"> | null;
    commissionRate: number | null;
    clinicId: import("convex/values").GenericId<"clinics">;
    userId: Id<"users">;
    currentUser: Doc<"users">;
}, {}, import("convex/server").GenericMutationCtx<{
    payments: {
        document: {
            _id: import("convex/values").GenericId<"payments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "notes" | "patientId" | "method" | "invoiceId" | "paidByPatientId" | "paidByPatientNameSnapshot" | "amount" | "effectiveAmount" | "paidAt" | "createdBy" | `method.${string}`) | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_clinic_paid_at: ["clinicId", "paidAt", "_creationTime"];
            by_paid_by_patient: ["paidByPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invoices: {
        document: {
            _id: import("convex/values").GenericId<"invoices">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "treatmentPlanId" | "visitId" | "totalAmount" | "invoiceNumber" | "billingPatientId" | "paidAmount" | "refundedAmount" | "issuedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_number: ["clinicId", "invoiceNumber", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_visit: ["visitId", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenses: {
        document: {
            _id: import("convex/values").GenericId<"expenses">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            branchId?: import("convex/values").GenericId<"branches"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            category: "other" | "stock_purchase";
            totalAmount: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "title" | "notes" | "branchId" | "category" | "totalAmount" | `category.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_clinic_and_category: ["clinicId", "category", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    users: {
        document: {
            _id: import("convex/values").GenericId<"users">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "image" | "imageStorageId" | "email" | "emailVerificationTime" | "phone" | "phoneVerificationTime" | "isAnonymous" | "isSuperAdmin" | "firstName" | "lastName" | "activeClinicId" | "lastSeenAt" | "archivedAt" | "archivedByUserId" | "archiveReason") | "_id";
        indexes: {
            email: ["email", "_creationTime"];
            by_archived_at: ["archivedAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinics: {
        document: {
            _id: import("convex/values").GenericId<"clinics">;
            _creationTime: number;
            logo?: string | undefined;
            logoStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
            nextInvoiceNumber?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            slug: string;
            currency: string;
            ownerId: import("convex/values").GenericId<"users">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "slug" | "logo" | "logoStorageId" | "currency" | "ownerId" | "nextInvoiceNumber") | "_id";
        indexes: {
            by_slug: ["slug", "_creationTime"];
            by_owner: ["ownerId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authSessions: {
        document: {
            _id: import("convex/values").GenericId<"authSessions">;
            _creationTime: number;
            impersonatedByUserId?: import("convex/values").GenericId<"users"> | undefined;
            impersonatedActiveClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
            impersonationStartedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            expirationTime: number;
        };
        fieldPaths: ("userId" | "expirationTime" | "impersonatedByUserId" | "impersonatedActiveClinicId" | "impersonationStartedAt" | "_creationTime") | "_id";
        indexes: {
            userId: ["userId", "_creationTime"];
            by_impersonated_by: ["impersonatedByUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    waitlistApplications: {
        document: {
            _id: import("convex/values").GenericId<"waitlistApplications">;
            _creationTime: number;
            firstName?: string | undefined;
            lastName?: string | undefined;
            email: string;
            createdAt: number;
            updatedAt: number;
        };
        fieldPaths: ("_creationTime" | "email" | "firstName" | "lastName" | "createdAt" | "updatedAt") | "_id";
        indexes: {
            by_email: ["email", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    adminImpersonationTickets: {
        document: {
            _id: import("convex/values").GenericId<"adminImpersonationTickets">;
            _creationTime: number;
            usedAt?: number | undefined;
            createdAt: number;
            ticketHash: string;
            adminUserId: import("convex/values").GenericId<"users">;
            targetUserId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "ticketHash" | "adminUserId" | "targetUserId" | "clinicId" | "expiresAt" | "usedAt") | "_id";
        indexes: {
            by_ticket_hash: ["ticketHash", "_creationTime"];
            by_admin: ["adminUserId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    userPreferences: {
        document: {
            _id: import("convex/values").GenericId<"userPreferences">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "language" | "primaryColor" | "foregroundOverride" | "fontSize" | "theme" | "starredColors" | "sidebar" | "sidebarLastOpen" | "hideNumbers" | "openCommandPaletteOnType" | "reduceMotion" | "unsavedChangesBehaviour" | "calendarZoom" | "useVisits" | "alwaysShowNumpad" | "calendarView" | "calendarRangeDays" | "calendarTimeZone" | "calendarTimeZoneMode" | "tablePreferences" | `language.${string}` | `foregroundOverride.${string}` | `fontSize.${string}` | `theme.${string}` | `sidebar.${string}` | `unsavedChangesBehaviour.${string}` | `calendarView.${string}` | `calendarRangeDays.${string}` | `calendarTimeZoneMode.${string}` | `tablePreferences.${string}`) | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branches: {
        document: {
            _id: import("convex/values").GenericId<"branches">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "publicId" | "code" | "address" | "city" | "state" | "postalCode" | "country" | "isMain" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_public_id: ["publicId", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    roles: {
        document: {
            _id: import("convex/values").GenericId<"roles">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            clinicId: import("convex/values").GenericId<"clinics"> | null;
            isSystem: boolean;
        };
        fieldPaths: ("_creationTime" | "name" | "clinicId" | "description" | "isSystem") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_name_and_clinic: ["name", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicMembers: {
        document: {
            _id: import("convex/values").GenericId<"clinicMembers">;
            _creationTime: number;
            deletedAt?: number | undefined;
            status?: "active" | "pending" | undefined;
            invitedBy?: import("convex/values").GenericId<"users"> | undefined;
            invitedAt?: number | undefined;
            acceptedAt?: number | undefined;
            userId: import("convex/values").GenericId<"users">;
            clinicId: import("convex/values").GenericId<"clinics">;
            roleId: import("convex/values").GenericId<"roles">;
            joinedAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "clinicId" | "deletedAt" | "roleId" | "status" | "invitedBy" | "invitedAt" | "acceptedAt" | "joinedAt") | "_id";
        indexes: {
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    permissions: {
        document: {
            _id: import("convex/values").GenericId<"permissions">;
            _creationTime: number;
            description?: string | undefined;
            name: string;
            resource: string;
            action: string;
        };
        fieldPaths: ("_creationTime" | "name" | "resource" | "action" | "description") | "_id";
        indexes: {
            by_name: ["name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    rolePermissions: {
        document: {
            _id: import("convex/values").GenericId<"rolePermissions">;
            _creationTime: number;
            roleId: import("convex/values").GenericId<"roles">;
            permissionId: import("convex/values").GenericId<"permissions">;
        };
        fieldPaths: ("_creationTime" | "roleId" | "permissionId") | "_id";
        indexes: {
            by_role: ["roleId", "_creationTime"];
            by_role_and_permission: ["roleId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    memberPermissionOverrides: {
        document: {
            _id: import("convex/values").GenericId<"memberPermissionOverrides">;
            _creationTime: number;
            permissionId: import("convex/values").GenericId<"permissions">;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            effect: "grant" | "revoke";
        };
        fieldPaths: ("_creationTime" | "permissionId" | "memberId" | "effect") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_member_and_permission: ["memberId", "permissionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    dentists: {
        document: {
            _id: import("convex/values").GenericId<"dentists">;
            _creationTime: number;
            deletedAt?: number | undefined;
            licenseNumber?: string | undefined;
            specialization?: string | undefined;
            createdAt: number;
            updatedAt: number;
            memberId: import("convex/values").GenericId<"clinicMembers">;
            color: string;
            commissionRate: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "deletedAt" | "memberId" | "licenseNumber" | "specialization" | "color" | "commissionRate") | "_id";
        indexes: {
            by_member: ["memberId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    invitations: {
        document: {
            _id: import("convex/values").GenericId<"invitations">;
            _creationTime: number;
            email: string;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expiresAt: number;
            roleId: import("convex/values").GenericId<"roles">;
            status: "pending" | "accepted" | "declined" | "expired" | "revoked";
            inviterId: import("convex/values").GenericId<"users">;
            tokenHash: string;
        };
        fieldPaths: ("_creationTime" | "email" | "createdAt" | "clinicId" | "expiresAt" | "roleId" | "status" | "inviterId" | "tokenHash") | "_id";
        indexes: {
            by_clinic_and_status: ["clinicId", "status", "_creationTime"];
            by_email: ["email", "_creationTime"];
            by_token: ["tokenHash", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    clinicSubscriptions: {
        document: {
            _id: import("convex/values").GenericId<"clinicSubscriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | "plan" | "source" | "version" | "cancelAtPeriodEnd" | "stripeSubscriptionId" | "trialStartedAt" | "trialEndsAt" | "periodEndsAt" | "gracePeriodEndsAt" | "transitionKind" | "scheduledTransitionId" | "trialConsumedPlans" | "lastTransitionAt" | "deactivatedAt" | `status.${string}` | `plan.${string}` | `source.${string}` | `transitionKind.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    accountTrials: {
        document: {
            _id: import("convex/values").GenericId<"accountTrials">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            updatedAt: number;
            plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
            source: "system_trial" | "owner_trial" | "manual" | "stripe" | "admin";
            startedAt: number;
            endsAt: number;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "updatedAt" | "plan" | "source" | `plan.${string}` | `source.${string}` | "startedAt" | "endsAt") | "_id";
        indexes: {
            by_user: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    notifications: {
        document: {
            _id: import("convex/values").GenericId<"notifications">;
            _creationTime: number;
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
        };
        fieldPaths: ("type" | "userId" | "_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "actorUserId" | "title" | "body" | "actionUrl" | "entityType" | "entityId" | "metadata" | "groupKey" | "isRead" | "readAt" | `metadata.${string}`) | "_id";
        indexes: {
            by_user_and_created_at: ["userId", "createdAt", "_creationTime"];
            by_user_and_updated_at: ["userId", "updatedAt", "_creationTime"];
            by_user_and_is_read_and_created_at: ["userId", "isRead", "createdAt", "_creationTime"];
            by_user_and_is_read_and_updated_at: ["userId", "isRead", "updatedAt", "_creationTime"];
            by_user_and_group_key_and_updated_at: ["userId", "groupKey", "updatedAt", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patients: {
        document: {
            _id: import("convex/values").GenericId<"patients">;
            _creationTime: number;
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
        };
        fieldPaths: ("userId" | "_creationTime" | "email" | "phone" | "createdAt" | "updatedAt" | "clinicId" | "address" | "city" | "state" | "postalCode" | "country" | "deletedAt" | "familyId" | "customId" | "fullName" | "dateOfBirth" | "gender" | "isChild" | "photoUrl" | "photoStorageId" | "notes" | "primaryDentistId" | "createdByUserId" | "linkCode" | "linkToken" | "balance" | "totalInvoiced" | "totalPaid" | "totalUnpaid" | "visitCount" | "lastVisitAt" | `gender.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_family: ["familyId", "_creationTime"];
            by_clinic_phone: ["clinicId", "phone", "_creationTime"];
            by_clinic_custom_id: ["clinicId", "customId", "_creationTime"];
            by_clinic_primary_dentist: ["clinicId", "primaryDentistId", "_creationTime"];
            by_clinic_created_by: ["clinicId", "createdByUserId", "_creationTime"];
            by_link_code: ["linkCode", "_creationTime"];
            by_link_token: ["linkToken", "_creationTime"];
            by_user_id: ["userId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {
            search_full_name: {
                searchField: "fullName";
                filterFields: "clinicId" | "deletedAt";
            };
        };
        vectorIndexes: {};
    };
    families: {
        document: {
            _id: import("convex/values").GenericId<"families">;
            _creationTime: number;
            name?: string | undefined;
            deletedAt?: number | undefined;
            color?: string | undefined;
            headPatientId?: import("convex/values").GenericId<"patients"> | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "color" | "headPatientId") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_head: ["clinicId", "headPatientId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    allergies: {
        document: {
            _id: import("convex/values").GenericId<"allergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            description?: string | undefined;
            dangerLevel?: "danger" | "normal" | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "dangerLevel" | `dangerLevel.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAllergies: {
        document: {
            _id: import("convex/values").GenericId<"patientAllergies">;
            _creationTime: number;
            deletedAt?: number | undefined;
            notes?: string | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            allergyId: import("convex/values").GenericId<"allergies">;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "allergyId") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_allergy: ["patientId", "allergyId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientAttachments: {
        document: {
            _id: import("convex/values").GenericId<"patientAttachments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "notes" | "patientId" | "storageId" | "fileName" | "mimeType" | "sizeBytes" | "uploadedBy") | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatments: {
        document: {
            _id: import("convex/values").GenericId<"treatments">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "code" | "deletedAt" | "description" | "color" | "price" | "sortOrder" | "isActive") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_clinic_code: ["clinicId", "code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    treatmentPlans: {
        document: {
            _id: import("convex/values").GenericId<"treatmentPlans">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_patient_and_status: ["patientId", "status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visits: {
        document: {
            _id: import("convex/values").GenericId<"visits">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "cancellationReason" | "branchId" | "treatmentPlanId" | "dentition" | "scheduledAt" | "endTime" | "patientArrivedAt" | "completedAt" | "noShowAt" | "totalPrice" | `dentition.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_patient_created_at: ["patientId", "createdAt", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_dentist_scheduled_at: ["dentistId", "scheduledAt", "_creationTime"];
            by_clinic_dentist_status: ["clinicId", "dentistId", "status", "_creationTime"];
            by_treatment_plan: ["treatmentPlanId", "_creationTime"];
            by_branch: ["branchId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitToothTreatments: {
        document: {
            _id: import("convex/values").GenericId<"visitToothTreatments">;
            _creationTime: number;
            priceOverride?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            treatmentId: import("convex/values").GenericId<"treatments">;
            toothNumber: number;
            catalogPrice: number;
            effectivePrice: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "treatmentId" | "toothNumber" | "catalogPrice" | "priceOverride" | "effectivePrice") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_tooth_treatment: ["visitId", "toothNumber", "treatmentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    stockItems: {
        document: {
            _id: import("convex/values").GenericId<"stockItems">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "imageStorageId" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "description" | "isActive" | "unit" | "lowStockThreshold" | "assetValue") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    visitStockItems: {
        document: {
            _id: import("convex/values").GenericId<"visitStockItems">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            visitId: import("convex/values").GenericId<"visits">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            quantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "visitId" | "stockItemId" | "quantity") | "_id";
        indexes: {
            by_visit: ["visitId", "_creationTime"];
            by_visit_and_stock_item: ["visitId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    branchStock: {
        document: {
            _id: import("convex/values").GenericId<"branchStock">;
            _creationTime: number;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            branchId: import("convex/values").GenericId<"branches">;
            stockItemId: import("convex/values").GenericId<"stockItems">;
            physicalQuantity: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "branchId" | "stockItemId" | "physicalQuantity") | "_id";
        indexes: {
            by_branch: ["branchId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_branch_and_stock_item: ["branchId", "stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    expenseItems: {
        document: {
            _id: import("convex/values").GenericId<"expenseItems">;
            _creationTime: number;
            description?: string | undefined;
            stockItemId?: import("convex/values").GenericId<"stockItems"> | undefined;
            quantity?: number | undefined;
            unitCost?: number | undefined;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            expenseId: import("convex/values").GenericId<"expenses">;
            totalCost: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "stockItemId" | "quantity" | "expenseId" | "unitCost" | "totalCost") | "_id";
        indexes: {
            by_expense: ["expenseId", "_creationTime"];
            by_stock_item: ["stockItemId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    paymentRefunds: {
        document: {
            _id: import("convex/values").GenericId<"paymentRefunds">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            invoiceId: import("convex/values").GenericId<"invoices">;
            amount: number;
            paymentId: import("convex/values").GenericId<"payments">;
            reason: string;
            triggeredByEntity: string;
        };
        fieldPaths: ("userId" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "invoiceId" | "amount" | "paymentId" | "reason" | "triggeredByEntity") | "_id";
        indexes: {
            by_invoice: ["invoiceId", "_creationTime"];
            by_payment: ["paymentId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    patientLedger: {
        document: {
            _id: import("convex/values").GenericId<"patientLedger">;
            _creationTime: number;
            createdBy?: import("convex/values").GenericId<"users"> | undefined;
            type: "payment_credit" | "refund_credit" | "manual_adjustment";
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            patientId: import("convex/values").GenericId<"patients">;
            amount: number;
            balanceAfter: number;
            refType: string;
            refId: string;
        };
        fieldPaths: ("type" | "_creationTime" | "createdAt" | "clinicId" | "patientId" | "amount" | "createdBy" | "balanceAfter" | "refType" | "refId" | `type.${string}`) | "_id";
        indexes: {
            by_patient: ["patientId", "_creationTime"];
            by_patient_and_created_at: ["patientId", "createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptions: {
        document: {
            _id: import("convex/values").GenericId<"prescriptions">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt" | "status" | `status.${string}` | "title" | "notes" | "patientId" | "dentistId" | "cancelledAt" | "issuedAt" | "clinicalDiagnosis") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_patient: ["patientId", "_creationTime"];
            by_dentist: ["dentistId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "quantity" | "prescriptionId" | "drugName" | "dosage" | "instructions" | "route" | "frequency" | "duration" | "specialInstructions") | "_id";
        indexes: {
            by_prescription: ["prescriptionId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplates: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplates">;
            _creationTime: number;
            deletedAt?: number | undefined;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
        };
        fieldPaths: ("_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "deletedAt") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_name: ["clinicId", "name", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    prescriptionTemplateMedications: {
        document: {
            _id: import("convex/values").GenericId<"prescriptionTemplateMedications">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "sortOrder" | "drugName" | "dosage" | "route" | "frequency" | "duration" | "specialInstructions" | "templateId") | "_id";
        indexes: {
            by_template: ["templateId", "_creationTime"];
            by_clinic: ["clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    exportJobs: {
        document: {
            _id: import("convex/values").GenericId<"exportJobs">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "status" | `status.${string}` | "startedAt" | "entityType" | "storageId" | "fileName" | "branchId" | "createdBy" | "duration" | "format" | "filtersJson" | "search" | "fileSizeBytes" | "rowCount" | "errorMessage" | "finishedAt" | `entityType.${string}` | `duration.${string}` | `format.${string}`) | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_clinic_and_entity_type: ["clinicId", "entityType", "_creationTime"];
            by_status: ["status", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReports: {
        document: {
            _id: import("convex/values").GenericId<"bugReports">;
            _creationTime: number;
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
        };
        fieldPaths: ("_creationTime" | "createdAt" | "updatedAt" | "clinicId" | "description" | "title" | "metadata" | `metadata.${string}` | "notionSyncStatus" | "reportedByUserId" | "reportedByName" | "reportedByEmail" | "currentUrl" | "userAgent" | "recordedAt" | "durationMs" | "eventCount" | "replayStorageId" | "replayContentType" | "replaySizeBytes" | "notionPageId" | "notionPageUrl" | "notionSyncedAt" | "notionLastAttemptAt" | "notionSyncAttempts" | "notionSyncError") | "_id";
        indexes: {
            by_clinic: ["clinicId", "_creationTime"];
            by_clinic_and_created_at: ["clinicId", "createdAt", "_creationTime"];
            by_reported_by_user_and_created_at: ["reportedByUserId", "createdAt", "_creationTime"];
            by_notion_sync_status: ["notionSyncStatus", "_creationTime"];
            by_created_at: ["createdAt", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    bugReportReplayBookmarks: {
        document: {
            _id: import("convex/values").GenericId<"bugReportReplayBookmarks">;
            _creationTime: number;
            description?: string | undefined;
            createdAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            title: string;
            createdByUserId: import("convex/values").GenericId<"users">;
            bugReportId: import("convex/values").GenericId<"bugReports">;
            offsetMs: number;
        };
        fieldPaths: ("_creationTime" | "createdAt" | "clinicId" | "description" | "title" | "createdByUserId" | "bugReportId" | "offsetMs") | "_id";
        indexes: {
            by_bug_report_and_created_at: ["bugReportId", "createdAt", "_creationTime"];
            by_clinic_and_bug_report: ["clinicId", "bugReportId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    savedFilters: {
        document: {
            _id: import("convex/values").GenericId<"savedFilters">;
            _creationTime: number;
            userId: import("convex/values").GenericId<"users">;
            name: string;
            createdAt: number;
            updatedAt: number;
            clinicId: import("convex/values").GenericId<"clinics">;
            feature: string;
            filterData: any;
        };
        fieldPaths: ("userId" | "_creationTime" | "name" | "createdAt" | "updatedAt" | "clinicId" | "feature" | "filterData" | `filterData.${string}`) | "_id";
        indexes: {
            by_user_and_clinic_and_feature: ["userId", "clinicId", "feature", "_creationTime"];
            by_user_and_clinic: ["userId", "clinicId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authAccounts: {
        document: {
            _id: import("convex/values").GenericId<"authAccounts">;
            _creationTime: number;
            secret?: string | undefined | undefined;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            userId: import("convex/values").GenericId<"users">;
            provider: string;
            providerAccountId: string;
        };
        fieldPaths: "_id" | ("userId" | "_creationTime" | "secret" | "provider" | "providerAccountId" | "emailVerified" | "phoneVerified");
        indexes: {
            userIdAndProvider: ["userId", "provider", "_creationTime"];
            providerAndAccountId: ["provider", "providerAccountId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRefreshTokens: {
        document: {
            _id: import("convex/values").GenericId<"authRefreshTokens">;
            _creationTime: number;
            firstUsedTime?: number | undefined | undefined;
            parentRefreshTokenId?: import("convex/values").GenericId<"authRefreshTokens"> | undefined;
            expirationTime: number;
            sessionId: import("convex/values").GenericId<"authSessions">;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "sessionId" | "firstUsedTime" | "parentRefreshTokenId");
        indexes: {
            sessionId: ["sessionId", "_creationTime"];
            sessionIdAndParentRefreshTokenId: ["sessionId", "parentRefreshTokenId", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerificationCodes: {
        document: {
            _id: import("convex/values").GenericId<"authVerificationCodes">;
            _creationTime: number;
            emailVerified?: string | undefined | undefined;
            phoneVerified?: string | undefined | undefined;
            verifier?: string | undefined | undefined;
            expirationTime: number;
            provider: string;
            accountId: import("convex/values").GenericId<"authAccounts">;
            code: string;
        };
        fieldPaths: "_id" | ("expirationTime" | "_creationTime" | "code" | "provider" | "emailVerified" | "phoneVerified" | "accountId" | "verifier");
        indexes: {
            accountId: ["accountId", "_creationTime"];
            code: ["code", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authVerifiers: {
        document: {
            _id: import("convex/values").GenericId<"authVerifiers">;
            _creationTime: number;
            sessionId?: import("convex/values").GenericId<"authSessions"> | undefined;
            signature?: string | undefined | undefined;
        };
        fieldPaths: "_id" | ("_creationTime" | "sessionId" | "signature");
        indexes: {
            signature: ["signature", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
    authRateLimits: {
        document: {
            _id: import("convex/values").GenericId<"authRateLimits">;
            _creationTime: number;
            identifier: string;
            lastAttemptTime: number;
            attemptsLeft: number;
        };
        fieldPaths: "_id" | ("_creationTime" | "identifier" | "lastAttemptTime" | "attemptsLeft");
        indexes: {
            identifier: ["identifier", "_creationTime"];
            by_id: ["_id"];
            by_creation_time: ["_creationTime"];
        };
        searchIndexes: {};
        vectorIndexes: {};
    };
}>, "public", object>;
export type AuthedQueryCtx = InferCustomCtx<typeof authedQuery>;
export type AuthedMutationCtx = InferCustomCtx<typeof authedMutation>;
export type ActiveClinicQueryCtx = InferCustomCtx<typeof activeClinicQuery>;
export type ActiveClinicMutationCtx = InferCustomCtx<typeof activeClinicMutation>;
export type ClinicQueryCtx = InferCustomCtx<typeof clinicQuery>;
export type ClinicMutationCtx = InferCustomCtx<typeof clinicMutation>;
export declare function requireClinicPermission(ctx: {
    permissions: ReadonlySet<string>;
}, permission: PermissionString): void;
