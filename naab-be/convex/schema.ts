import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  allergyDangerLevelValidator,
  expenseCategoryValidator,
  exportJobDurationValidator,
  exportJobEntityTypeValidator,
  exportJobFormatValidator,
  exportJobStatusValidator,
  invoiceStatusValidator,
  ledgerEntryTypeValidator,
  patientGenderValidator,
  paymentMethodValidator,
  prescriptionStatusValidator,
  treatmentPlanStatusValidator,
  treatmentScopeValidator,
  visitDentitionValidator,
  visitStatusValidator,
} from "./lib/clinical";
import {
  subscriptionPlanValidator,
  subscriptionSourceValidator,
  subscriptionStatusValidator,
  subscriptionTransitionKindValidator,
} from "./lib/subscriptions";
import {
  calendarRangeDaysValidator,
  calendarTimeZoneModeValidator,
  calendarViewValidator,
  fontSizeValidator,
  foregroundOverrideValidator,
  languagePreferenceValidator,
  sidebarPreferenceValidator,
  tablePreferencesValidator,
  themeModeValidator,
  unsavedChangesBehaviourValidator,
} from "./model/userPreferences";
import { notionSyncStatusValidator } from "./model/bugReports/notion";

export default defineSchema({
  ...authTables,
  authSessions: defineTable({
    userId: v.id("users"),
    expirationTime: v.number(),
    impersonatedByUserId: v.optional(v.id("users")),
    impersonatedActiveClinicId: v.optional(v.id("clinics")),
    impersonationStartedAt: v.optional(v.number()),
  })
    .index("userId", ["userId"])
    .index("by_impersonated_by", ["impersonatedByUserId"]),
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    imageStorageId: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    isSuperAdmin: v.optional(v.boolean()),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    activeClinicId: v.optional(v.id("clinics")),
    lastSeenAt: v.optional(v.number()),
    notificationsReadAt: v.optional(v.number()),
    archivedAt: v.optional(v.number()),
    archivedByUserId: v.optional(v.id("users")),
    archiveReason: v.optional(v.string()),
  })
    .index("email", ["email"])
    .index("by_archived_at", ["archivedAt"]),
  adminImpersonationTickets: defineTable({
    ticketHash: v.string(),
    adminUserId: v.id("users"),
    targetUserId: v.id("users"),
    clinicId: v.id("clinics"),
    expiresAt: v.number(),
    createdAt: v.number(),
    usedAt: v.optional(v.number()),
  })
    .index("by_ticket_hash", ["ticketHash"])
    .index("by_admin", ["adminUserId"]),
  userPreferences: defineTable({
    userId: v.id("users"),
    language: v.optional(languagePreferenceValidator),
    primaryColor: v.optional(v.string()),
    foregroundOverride: v.optional(foregroundOverrideValidator),
    fontSize: v.optional(fontSizeValidator),
    theme: v.optional(themeModeValidator),
    starredColors: v.optional(v.array(v.string())),
    sidebar: v.optional(sidebarPreferenceValidator),
    sidebarLastOpen: v.optional(v.boolean()),
    hideNumbers: v.optional(v.boolean()),
    openCommandPaletteOnType: v.optional(v.boolean()),
    reduceMotion: v.optional(v.boolean()),
    unsavedChangesBehaviour: v.optional(unsavedChangesBehaviourValidator),
    calendarZoom: v.optional(v.number()),
    useVisits: v.optional(v.boolean()),
    alwaysShowNumpad: v.optional(v.boolean()),
    aiAssistantPanelExpanded: v.optional(v.boolean()),
    calendarView: v.optional(calendarViewValidator),
    calendarRangeDays: v.optional(calendarRangeDaysValidator),
    calendarTimeZone: v.optional(v.string()),
    calendarTimeZoneMode: v.optional(calendarTimeZoneModeValidator),
    tablePreferences: v.optional(tablePreferencesValidator),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),
  clinics: defineTable({
    name: v.string(),
    slug: v.string(),
    logo: v.optional(v.string()),
    logoStorageId: v.optional(v.string()),
    currency: v.string(),
    ownerId: v.id("users"),
    nextInvoiceNumber: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_owner", ["ownerId"]),
  branches: defineTable({
    clinicId: v.id("clinics"),
    publicId: v.optional(v.string()),
    name: v.string(),
    code: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    state: v.optional(v.string()),
    postalCode: v.optional(v.string()),
    country: v.optional(v.string()),
    searchText: v.optional(v.string()),
    isMain: v.boolean(),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_public_id", ["publicId"])
    .index("by_clinic_created_at", ["clinicId", "createdAt"])
    .index("by_clinic_code", ["clinicId", "code"])
    .index("by_clinic_name", ["clinicId", "name"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["clinicId", "deletedAt"],
    }),
  clinicMembers: defineTable({
    userId: v.id("users"),
    clinicId: v.id("clinics"),
    roleId: v.id("roles"),
    status: v.optional(v.union(v.literal("pending"), v.literal("active"))),
    invitedBy: v.optional(v.id("users")),
    invitedAt: v.optional(v.number()),
    acceptedAt: v.optional(v.number()),
    joinedAt: v.number(),
    searchText: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
  })
    .index("by_user_and_clinic", ["userId", "clinicId"])
    .index("by_clinic", ["clinicId"])
    .index("by_user", ["userId"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["clinicId", "deletedAt"],
    }),
  permissions: defineTable({
    name: v.string(),
    resource: v.string(),
    action: v.string(),
    description: v.optional(v.string()),
  }).index("by_name", ["name"]),
  roles: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    clinicId: v.union(v.id("clinics"), v.null()),
    isSystem: v.boolean(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_name_and_clinic", ["name", "clinicId"]),
  rolePermissions: defineTable({
    roleId: v.id("roles"),
    permissionId: v.id("permissions"),
  })
    .index("by_role", ["roleId"])
    .index("by_role_and_permission", ["roleId", "permissionId"]),
  memberPermissionOverrides: defineTable({
    memberId: v.id("clinicMembers"),
    permissionId: v.id("permissions"),
    effect: v.union(v.literal("grant"), v.literal("revoke")),
  })
    .index("by_member", ["memberId"])
    .index("by_member_and_permission", ["memberId", "permissionId"]),
  dentists: defineTable({
    memberId: v.id("clinicMembers"),
    licenseNumber: v.optional(v.string()),
    specialization: v.optional(v.string()),
    color: v.string(),
    commissionRate: v.number(),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_member", ["memberId"]),
  invitations: defineTable({
    email: v.string(),
    clinicId: v.id("clinics"),
    roleId: v.id("roles"),
    inviterId: v.id("users"),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("declined"),
      v.literal("expired"),
      v.literal("revoked"),
    ),
    expiresAt: v.number(),
    tokenHash: v.string(),
    createdAt: v.number(),
  })
    .index("by_clinic_and_status", ["clinicId", "status"])
    .index("by_email", ["email"])
    .index("by_token", ["tokenHash"]),
  clinicSubscriptions: defineTable({
    clinicId: v.id("clinics"),
    plan: subscriptionPlanValidator,
    status: subscriptionStatusValidator,
    source: subscriptionSourceValidator,
    version: v.number(),
    cancelAtPeriodEnd: v.boolean(),
    stripeSubscriptionId: v.optional(v.string()),
    trialStartedAt: v.optional(v.number()),
    trialEndsAt: v.optional(v.number()),
    periodEndsAt: v.optional(v.number()),
    gracePeriodEndsAt: v.optional(v.number()),
    transitionKind: v.optional(subscriptionTransitionKindValidator),
    scheduledTransitionId: v.optional(v.string()),
    trialConsumedPlans: v.array(subscriptionPlanValidator),
    createdAt: v.number(),
    updatedAt: v.number(),
    lastTransitionAt: v.optional(v.number()),
    deactivatedAt: v.optional(v.number()),
  }).index("by_clinic", ["clinicId"]),
  accountTrials: defineTable({
    userId: v.id("users"),
    plan: subscriptionPlanValidator,
    source: subscriptionSourceValidator,
    startedAt: v.number(),
    endsAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),
  notifications: defineTable({
    userId: v.id("users"),
    clinicId: v.union(v.id("clinics"), v.null()),
    actorUserId: v.union(v.id("users"), v.null()),
    type: v.string(),
    title: v.string(),
    body: v.union(v.string(), v.null()),
    actionUrl: v.union(v.string(), v.null()),
    entityType: v.union(v.string(), v.null()),
    entityId: v.union(v.string(), v.null()),

    metadata: v.optional(v.any()),

    groupKey: v.union(v.string(), v.null()),
    isRead: v.boolean(),
    readAt: v.union(v.number(), v.null()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user_and_created_at", ["userId", "createdAt"])
    .index("by_user_and_updated_at", ["userId", "updatedAt"])
    .index("by_user_and_is_read_and_created_at", [
      "userId",
      "isRead",
      "createdAt",
    ])
    .index("by_user_and_is_read_and_updated_at", [
      "userId",
      "isRead",
      "updatedAt",
    ])
    .index("by_user_and_group_key_and_updated_at", [
      "userId",
      "groupKey",
      "updatedAt",
    ])
    .index("by_clinic_and_created_at", ["clinicId", "createdAt"]),
  families: defineTable({
    clinicId: v.id("clinics"),
    name: v.optional(v.string()),
    headPatientId: v.optional(v.id("patients")),
    color: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_deleted_created_at", [
      "clinicId",
      "deletedAt",
      "createdAt",
    ])
    .index("by_clinic_head", ["clinicId", "headPatientId"]),
  patients: defineTable({
    clinicId: v.id("clinics"),
    familyId: v.optional(v.id("families")),
    customId: v.optional(v.string()),
    fullName: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    searchText: v.optional(v.string()),
    dateOfBirth: v.optional(v.string()),
    gender: v.optional(patientGenderValidator),
    isChild: v.optional(v.boolean()),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    state: v.optional(v.string()),
    postalCode: v.optional(v.string()),
    country: v.optional(v.string()),
    photoUrl: v.optional(v.string()),
    photoStorageId: v.optional(v.string()),
    notes: v.optional(v.string()),
    primaryDentistId: v.optional(v.id("dentists")),
    userId: v.optional(v.id("users")),
    createdByUserId: v.optional(v.id("users")),
    balance: v.number(),
    totalInvoiced: v.number(),
    totalPaid: v.number(),
    totalUnpaid: v.number(),
    visitCount: v.number(),
    lastVisitAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
    // Legacy patient-portal fields — remove after stripPatientLinkFields migration.
    linkCode: v.optional(v.string()),
    linkToken: v.optional(v.string()),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_created_at", ["clinicId", "createdAt"])
    .index("by_clinic_full_name", ["clinicId", "fullName"])
    .index("by_clinic_deleted_created_at", [
      "clinicId",
      "deletedAt",
      "createdAt",
    ])
    .index("by_clinic_deleted_full_name", ["clinicId", "deletedAt", "fullName"])
    .index("by_family", ["familyId"])
    .index("by_clinic_phone", ["clinicId", "phone"])
    .index("by_clinic_custom_id", ["clinicId", "customId"])
    .index("by_clinic_primary_dentist", ["clinicId", "primaryDentistId"])
    .index("by_clinic_created_by", ["clinicId", "createdByUserId"])
    .index("by_user_id", ["userId"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["clinicId", "deletedAt"],
    })
    .searchIndex("search_full_name", {
      searchField: "fullName",
      filterFields: ["clinicId", "deletedAt"],
    }),
  patientAccessStates: defineTable({
    clinicId: v.id("clinics"),
    rebuiltAt: v.number(),
    updatedAt: v.number(),
  }).index("by_clinic", ["clinicId"]),
  dentistPatientAccess: defineTable({
    clinicId: v.id("clinics"),
    dentistId: v.id("dentists"),
    patientId: v.id("patients"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_patient", ["patientId"])
    .index("by_clinic_dentist", ["clinicId", "dentistId"])
    .index("by_clinic_dentist_patient", ["clinicId", "dentistId", "patientId"]),
  allergies: defineTable({
    clinicId: v.id("clinics"),
    name: v.string(),
    description: v.optional(v.string()),
    dangerLevel: v.optional(allergyDangerLevelValidator),
    searchText: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_name", ["clinicId", "name"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["clinicId", "deletedAt"],
    }),
  patientAllergies: defineTable({
    clinicId: v.id("clinics"),
    patientId: v.id("patients"),
    allergyId: v.id("allergies"),
    notes: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_patient", ["patientId"])
    .index("by_patient_and_allergy", ["patientId", "allergyId"]),
  patientAttachments: defineTable({
    clinicId: v.id("clinics"),
    patientId: v.id("patients"),
    storageId: v.string(),
    fileName: v.string(),
    mimeType: v.string(),
    sizeBytes: v.number(),
    notes: v.optional(v.string()),
    uploadedBy: v.id("users"),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_patient", ["patientId"])
    .index("by_clinic", ["clinicId"]),
  treatments: defineTable({
    clinicId: v.id("clinics"),
    name: v.string(),
    code: v.optional(v.string()),
    description: v.optional(v.string()),
    price: v.number(),
    color: v.optional(v.string()),
    scope: v.optional(treatmentScopeValidator),
    sortOrder: v.optional(v.number()),
    isActive: v.boolean(),
    searchText: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_sort_order", ["clinicId", "sortOrder"])
    .index("by_clinic_name", ["clinicId", "name"])
    .index("by_clinic_code", ["clinicId", "code"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["clinicId", "deletedAt", "isActive"],
    }),
  treatmentPlans: defineTable({
    clinicId: v.id("clinics"),
    patientId: v.id("patients"),
    dentistId: v.id("dentists"),
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
    status: treatmentPlanStatusValidator,
    cancelledAt: v.optional(v.number()),
    cancellationReason: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_patient", ["patientId"])
    .index("by_dentist", ["dentistId"])
    .index("by_patient_and_status", ["patientId", "status"]),
  visits: defineTable({
    clinicId: v.id("clinics"),
    patientId: v.id("patients"),
    dentistId: v.id("dentists"),
    branchId: v.id("branches"),
    treatmentPlanId: v.optional(v.id("treatmentPlans")),
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
    status: visitStatusValidator,
    dentition: v.optional(visitDentitionValidator),
    scheduledAt: v.optional(v.number()),
    endTime: v.optional(v.number()),
    patientArrived: v.optional(v.boolean()),
    patientArrivedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    cancelledAt: v.optional(v.number()),
    noShowAt: v.optional(v.number()),
    cancellationReason: v.optional(v.string()),
    totalPrice: v.number(),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_created_at", ["clinicId", "createdAt"])
    .index("by_clinic_deleted_created_at", [
      "clinicId",
      "deletedAt",
      "createdAt",
    ])
    .index("by_clinic_deleted_scheduled_at", [
      "clinicId",
      "deletedAt",
      "scheduledAt",
    ])
    .index("by_clinic_deleted_status_scheduled_at", [
      "clinicId",
      "deletedAt",
      "status",
      "scheduledAt",
    ])
    .index("by_patient", ["patientId"])
    .index("by_patient_created_at", ["patientId", "createdAt"])
    .index("by_patient_deleted_created_at", [
      "patientId",
      "deletedAt",
      "createdAt",
    ])
    .index("by_dentist", ["dentistId"])
    .index("by_dentist_scheduled_at", ["dentistId", "scheduledAt"])
    .index("by_clinic_dentist_deleted_created_at", [
      "clinicId",
      "dentistId",
      "deletedAt",
      "createdAt",
    ])
    .index("by_clinic_dentist_deleted_scheduled_at", [
      "clinicId",
      "dentistId",
      "deletedAt",
      "scheduledAt",
    ])
    .index("by_clinic_dentist_deleted_status_scheduled_at", [
      "clinicId",
      "dentistId",
      "deletedAt",
      "status",
      "scheduledAt",
    ])
    .index("by_clinic_status_scheduled_at", [
      "clinicId",
      "status",
      "scheduledAt",
    ])
    .index("by_patient_status_scheduled_at", [
      "patientId",
      "status",
      "scheduledAt",
    ])
    .index("by_clinic_dentist_status", ["clinicId", "dentistId", "status"])
    .index("by_treatment_plan", ["treatmentPlanId"])
    .index("by_branch", ["branchId"]),
  visitToothTreatments: defineTable({
    clinicId: v.id("clinics"),
    visitId: v.id("visits"),
    treatmentId: v.id("treatments"),
    toothNumber: v.number(),
    toothNumbers: v.optional(v.array(v.number())),
    scope: v.optional(treatmentScopeValidator),
    catalogPrice: v.number(),
    priceOverride: v.optional(v.number()),
    effectivePrice: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_visit", ["visitId"])
    .index("by_visit_tooth_treatment", [
      "visitId",
      "toothNumber",
      "treatmentId",
    ]),
  visitStockItems: defineTable({
    clinicId: v.id("clinics"),
    visitId: v.id("visits"),
    stockItemId: v.id("stockItems"),
    quantity: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_visit", ["visitId"])
    .index("by_visit_and_stock_item", ["visitId", "stockItemId"]),
  stockItems: defineTable({
    clinicId: v.id("clinics"),
    name: v.string(),
    unit: v.optional(v.string()),
    description: v.optional(v.string()),
    imageStorageId: v.optional(v.string()),
    isActive: v.boolean(),
    searchText: v.optional(v.string()),
    lowStockThreshold: v.optional(v.number()),
    assetValue: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_name", ["clinicId", "name"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["clinicId", "deletedAt", "isActive"],
    }),
  branchStock: defineTable({
    clinicId: v.id("clinics"),
    branchId: v.id("branches"),
    stockItemId: v.id("stockItems"),
    physicalQuantity: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_branch", ["branchId"])
    .index("by_stock_item", ["stockItemId"])
    .index("by_clinic_stock_item", ["clinicId", "stockItemId"])
    .index("by_branch_and_stock_item", ["branchId", "stockItemId"]),
  expenses: defineTable({
    clinicId: v.id("clinics"),
    branchId: v.optional(v.id("branches")),
    allBranches: v.optional(v.boolean()),
    branchSnapshot: v.optional(
      v.array(
        v.object({
          branchId: v.id("branches"),
          publicId: v.string(),
          name: v.string(),
        }),
      ),
    ),
    category: expenseCategoryValidator,
    title: v.string(),
    notes: v.optional(v.string()),
    totalAmount: v.number(),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_created_at", ["clinicId", "createdAt"])
    .index("by_branch", ["branchId"])
    .index("by_clinic_and_category", ["clinicId", "category"]),
  expenseItems: defineTable({
    clinicId: v.id("clinics"),
    expenseId: v.id("expenses"),
    stockItemId: v.optional(v.id("stockItems")),
    description: v.optional(v.string()),
    quantity: v.optional(v.number()),
    unitCost: v.optional(v.number()),
    totalCost: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_expense", ["expenseId"])
    .index("by_stock_item", ["stockItemId"]),
  financialAggregateStates: defineTable({
    clinicId: v.id("clinics"),
    rebuiltAt: v.number(),
    updatedAt: v.number(),
  }).index("by_clinic", ["clinicId"]),
  financialCounters: defineTable({
    clinicId: v.id("clinics"),
    scope: v.union(v.literal("clinic"), v.literal("dentist")),
    dentistId: v.optional(v.id("dentists")),
    outstandingTotal: v.number(),
    outstandingCount: v.number(),
    paymentTotal: v.number(),
    paymentCount: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic_scope", ["clinicId", "scope"])
    .index("by_clinic_scope_dentist", ["clinicId", "scope", "dentistId"]),
  treasuryPaymentFacts: defineTable({
    clinicId: v.id("clinics"),
    paymentId: v.id("payments"),
    invoiceId: v.id("invoices"),
    patientId: v.id("patients"),
    dentistId: v.id("dentists"),
    invoiceNumber: v.string(),
    patientName: v.string(),
    paidAt: v.number(),
    effectiveAmount: v.number(),
    invoiceDeletedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_payment", ["paymentId"])
    .index("by_invoice", ["invoiceId"])
    .index("by_clinic_paid_at", ["clinicId", "paidAt"])
    .index("by_clinic_dentist_paid_at", ["clinicId", "dentistId", "paidAt"]),
  invoices: defineTable({
    clinicId: v.id("clinics"),
    invoiceNumber: v.union(v.number(), v.string()),
    patientId: v.id("patients"),
    billingPatientId: v.optional(v.id("patients")),
    dentistId: v.id("dentists"),
    visitId: v.optional(v.id("visits")),
    treatmentPlanId: v.optional(v.id("treatmentPlans")),
    status: invoiceStatusValidator,
    totalAmount: v.number(),
    paidAmount: v.number(),
    refundedAmount: v.number(),
    searchText: v.optional(v.string()),
    issuedAt: v.optional(v.number()),
    cancelledAt: v.optional(v.number()),
    cancellationReason: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_created_at", ["clinicId", "createdAt"])
    .index("by_clinic_number", ["clinicId", "invoiceNumber"])
    .index("by_patient", ["patientId"])
    .index("by_visit", ["visitId"])
    .index("by_treatment_plan", ["treatmentPlanId"])
    .index("by_dentist", ["dentistId"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["clinicId", "deletedAt", "dentistId", "patientId"],
    }),
  payments: defineTable({
    clinicId: v.id("clinics"),
    invoiceId: v.id("invoices"),
    patientId: v.id("patients"),
    paidByPatientId: v.id("patients"),
    paidByPatientNameSnapshot: v.string(),
    amount: v.number(),
    effectiveAmount: v.number(),
    method: paymentMethodValidator,
    notes: v.optional(v.string()),
    paidAt: v.number(),
    createdBy: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_invoice", ["invoiceId"])
    .index("by_clinic_paid_at", ["clinicId", "paidAt"])
    .index("by_paid_by_patient", ["paidByPatientId"]),
  paymentRefunds: defineTable({
    clinicId: v.id("clinics"),
    invoiceId: v.id("invoices"),
    paymentId: v.id("payments"),
    patientId: v.id("patients"),
    amount: v.number(),
    reason: v.string(),
    triggeredByEntity: v.string(),
    userId: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_invoice", ["invoiceId"])
    .index("by_payment", ["paymentId"]),
  patientLedger: defineTable({
    clinicId: v.id("clinics"),
    patientId: v.id("patients"),
    amount: v.number(),
    balanceAfter: v.number(),
    type: ledgerEntryTypeValidator,
    refType: v.string(),
    refId: v.string(),
    createdBy: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_patient", ["patientId"])
    .index("by_patient_and_created_at", ["patientId", "createdAt"]),
  prescriptions: defineTable({
    clinicId: v.id("clinics"),
    patientId: v.id("patients"),
    dentistId: v.id("dentists"),
    title: v.optional(v.string()),
    clinicalDiagnosis: v.optional(v.string()),
    notes: v.optional(v.string()),
    status: prescriptionStatusValidator,
    issuedAt: v.optional(v.number()),
    cancelledAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_patient", ["patientId"])
    .index("by_dentist", ["dentistId"]),
  prescriptionMedications: defineTable({
    clinicId: v.id("clinics"),
    prescriptionId: v.id("prescriptions"),
    name: v.string(),
    drugName: v.optional(v.string()),
    dosage: v.optional(v.string()),
    instructions: v.optional(v.string()),
    quantity: v.optional(v.string()),
    route: v.optional(v.string()),
    frequency: v.optional(v.string()),
    duration: v.optional(v.string()),
    specialInstructions: v.optional(v.string()),
    sortOrder: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_prescription", ["prescriptionId"]),
  prescriptionTemplates: defineTable({
    clinicId: v.id("clinics"),
    name: v.string(),
    searchText: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_name", ["clinicId", "name"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["clinicId", "deletedAt"],
    }),
  prescriptionTemplateMedications: defineTable({
    clinicId: v.id("clinics"),
    templateId: v.id("prescriptionTemplates"),
    drugName: v.string(),
    dosage: v.optional(v.string()),
    route: v.optional(v.string()),
    frequency: v.optional(v.string()),
    duration: v.optional(v.string()),
    specialInstructions: v.optional(v.string()),
    sortOrder: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_template", ["templateId"])
    .index("by_clinic", ["clinicId"]),
  exportJobs: defineTable({
    clinicId: v.id("clinics"),
    createdBy: v.id("users"),
    entityType: exportJobEntityTypeValidator,
    format: exportJobFormatValidator,
    status: exportJobStatusValidator,
    duration: exportJobDurationValidator,
    branchId: v.optional(v.id("branches")),
    filtersJson: v.optional(v.string()),
    search: v.optional(v.string()),
    searchText: v.optional(v.string()),
    storageId: v.optional(v.string()),
    fileName: v.optional(v.string()),
    fileSizeBytes: v.optional(v.number()),
    rowCount: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
    startedAt: v.optional(v.number()),
    finishedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_and_created_at", ["clinicId", "createdAt"])
    .index("by_clinic_and_entity_type", ["clinicId", "entityType"])
    .index("by_status", ["status"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["clinicId", "entityType", "status"],
    }),
  bugReports: defineTable({
    clinicId: v.id("clinics"),
    reportedByUserId: v.id("users"),
    reportedByName: v.string(),
    reportedByEmail: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    currentUrl: v.string(),
    userAgent: v.string(),
    recordedAt: v.number(),
    durationMs: v.number(),
    eventCount: v.number(),
    replayStorageId: v.optional(v.string()),
    replayContentType: v.optional(
      v.union(v.literal("application/json"), v.literal("application/gzip")),
    ),
    replaySizeBytes: v.optional(v.number()),
    metadata: v.optional(v.any()),
    notionSyncStatus: notionSyncStatusValidator,
    notionPageId: v.optional(v.string()),
    notionPageUrl: v.optional(v.string()),
    notionSyncedAt: v.optional(v.number()),
    notionLastAttemptAt: v.optional(v.number()),
    notionSyncAttempts: v.number(),
    notionSyncError: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_and_created_at", ["clinicId", "createdAt"])
    .index("by_reported_by_user_and_created_at", [
      "reportedByUserId",
      "createdAt",
    ])
    .index("by_notion_sync_status", ["notionSyncStatus"])
    .index("by_created_at", ["createdAt"]),
  bugReportReplayBookmarks: defineTable({
    clinicId: v.id("clinics"),
    bugReportId: v.id("bugReports"),
    createdByUserId: v.id("users"),
    offsetMs: v.number(),
    title: v.string(),
    description: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_bug_report_and_created_at", ["bugReportId", "createdAt"])
    .index("by_clinic_and_bug_report", ["clinicId", "bugReportId"]),
  savedFilters: defineTable({
    userId: v.id("users"),
    clinicId: v.id("clinics"),
    feature: v.string(),
    name: v.string(),

    filterData: v.any(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user_and_clinic_and_feature", ["userId", "clinicId", "feature"])
    .index("by_user_and_clinic", ["userId", "clinicId"]),
  assistantThreads: defineTable({
    threadId: v.string(),
    userId: v.id("users"),
    clinicId: v.id("clinics"),
    title: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_thread", ["threadId"])
    .index("by_user_clinic_updated", ["userId", "clinicId", "updatedAt"]),
  clinicAiCreditPeriods: defineTable({
    clinicId: v.id("clinics"),
    subscriptionId: v.optional(v.id("clinicSubscriptions")),
    subscriptionVersion: v.optional(v.number()),
    plan: subscriptionPlanValidator,
    status: v.union(v.literal("active"), v.literal("closed")),
    periodStartedAt: v.number(),
    periodEndsAt: v.number(),
    allowanceUsdMicros: v.number(),
    overrideAllowanceUsdMicros: v.optional(v.number()),
    spentUsdMicros: v.number(),
    reservedUsdMicros: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
    closedAt: v.optional(v.number()),
  })
    .index("by_clinic_status", ["clinicId", "status"])
    .index("by_clinic_period", ["clinicId", "periodStartedAt"])
    .index("by_subscription_version", [
      "subscriptionId",
      "subscriptionVersion",
    ]),
  clinicAiUsageLedger: defineTable({
    clinicId: v.id("clinics"),
    periodId: v.id("clinicAiCreditPeriods"),
    reservationLedgerId: v.optional(v.id("clinicAiUsageLedger")),
    userId: v.optional(v.id("users")),
    threadId: v.optional(v.string()),
    feature: v.string(),
    type: v.union(
      v.literal("reserve"),
      v.literal("usage"),
      v.literal("release"),
    ),
    status: v.optional(
      v.union(
        v.literal("reserved"),
        v.literal("settled"),
        v.literal("released"),
      ),
    ),
    idempotencyKey: v.optional(v.string()),
    reservedUsdMicros: v.optional(v.number()),
    actualUsdMicros: v.optional(v.number()),
    releasedUsdMicros: v.optional(v.number()),
    usage: v.optional(v.any()),
    providerMetadata: v.optional(v.any()),
    pricingSource: v.optional(
      v.union(
        v.literal("openrouter_usage"),
        v.literal("token_estimate"),
        v.literal("none"),
      ),
    ),
    model: v.optional(v.string()),
    provider: v.optional(v.string()),
    reason: v.optional(v.string()),
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_period", ["periodId"])
    .index("by_clinic_created", ["clinicId", "startedAt"])
    .index("by_idempotency", ["idempotencyKey"]),
});
