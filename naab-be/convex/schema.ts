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
import {
  aiActionResultValidator,
  aiConversationModeValidator,
  aiMessageRoleValidator,
  aiToolCallValidator,
  aiTopUpPackValidator,
  aiTopUpStatusValidator,
} from "./lib/ai/schemaValidators";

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
    archivedAt: v.optional(v.number()),
    archivedByUserId: v.optional(v.id("users")),
    archiveReason: v.optional(v.string()),
  })
    .index("email", ["email"])
    .index("by_archived_at", ["archivedAt"]),
  waitlistApplications: defineTable({
    email: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_email", ["email"]),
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
    isMain: v.boolean(),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_public_id", ["publicId"])
    .index("by_clinic_code", ["clinicId", "code"])
    .index("by_clinic_name", ["clinicId", "name"]),
  clinicMembers: defineTable({
    userId: v.id("users"),
    clinicId: v.id("clinics"),
    roleId: v.id("roles"),
    status: v.optional(v.union(v.literal("pending"), v.literal("active"))),
    invitedBy: v.optional(v.id("users")),
    invitedAt: v.optional(v.number()),
    acceptedAt: v.optional(v.number()),
    joinedAt: v.number(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_user_and_clinic", ["userId", "clinicId"])
    .index("by_clinic", ["clinicId"])
    .index("by_user", ["userId"]),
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
    .index("by_clinic_head", ["clinicId", "headPatientId"]),
  patients: defineTable({
    clinicId: v.id("clinics"),
    familyId: v.optional(v.id("families")),
    customId: v.optional(v.string()),
    fullName: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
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
    linkCode: v.string(),
    linkToken: v.string(),
    balance: v.number(),
    totalInvoiced: v.number(),
    totalPaid: v.number(),
    totalUnpaid: v.number(),
    visitCount: v.number(),
    lastVisitAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_family", ["familyId"])
    .index("by_clinic_phone", ["clinicId", "phone"])
    .index("by_clinic_custom_id", ["clinicId", "customId"])
    .index("by_clinic_primary_dentist", ["clinicId", "primaryDentistId"])
    .index("by_clinic_created_by", ["clinicId", "createdByUserId"])
    .index("by_link_code", ["linkCode"])
    .index("by_link_token", ["linkToken"])
    .index("by_user_id", ["userId"])
    .searchIndex("search_full_name", {
      searchField: "fullName",
      filterFields: ["clinicId", "deletedAt"],
    }),
  allergies: defineTable({
    clinicId: v.id("clinics"),
    name: v.string(),
    description: v.optional(v.string()),
    dangerLevel: v.optional(allergyDangerLevelValidator),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_name", ["clinicId", "name"]),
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
    sortOrder: v.optional(v.number()),
    isActive: v.boolean(),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_name", ["clinicId", "name"])
    .index("by_clinic_code", ["clinicId", "code"]),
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
    .index("by_patient", ["patientId"])
    .index("by_patient_created_at", ["patientId", "createdAt"])
    .index("by_dentist", ["dentistId"])
    .index("by_dentist_scheduled_at", ["dentistId", "scheduledAt"])
    .index("by_clinic_dentist_status", ["clinicId", "dentistId", "status"])
    .index("by_treatment_plan", ["treatmentPlanId"])
    .index("by_branch", ["branchId"]),
  visitToothTreatments: defineTable({
    clinicId: v.id("clinics"),
    visitId: v.id("visits"),
    treatmentId: v.id("treatments"),
    toothNumber: v.number(),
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
    lowStockThreshold: v.optional(v.number()),
    assetValue: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_name", ["clinicId", "name"]),
  branchStock: defineTable({
    clinicId: v.id("clinics"),
    branchId: v.id("branches"),
    stockItemId: v.id("stockItems"),
    physicalQuantity: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_branch", ["branchId"])
    .index("by_stock_item", ["stockItemId"])
    .index("by_branch_and_stock_item", ["branchId", "stockItemId"]),
  expenses: defineTable({
    clinicId: v.id("clinics"),
    branchId: v.optional(v.id("branches")),
    category: expenseCategoryValidator,
    title: v.string(),
    notes: v.optional(v.string()),
    totalAmount: v.number(),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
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
  invoices: defineTable({
    clinicId: v.id("clinics"),
    // Legacy rows may still hold a numeric sequence; new invoices use a 4-char code.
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
    .index("by_dentist", ["dentistId"]),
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
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic", ["clinicId"])
    .index("by_clinic_name", ["clinicId", "name"]),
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
    .index("by_status", ["status"]),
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
      v.union(
        v.literal("application/json"),
        v.literal("application/gzip"),
      ),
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

  aiConversations: defineTable({
    clinicId: v.id("clinics"),
    userId: v.id("users"),
    title: v.string(),
    mode: aiConversationModeValidator,
    model: v.optional(v.string()),
    archivedAt: v.optional(v.number()),
    createdAt: v.number(),
    lastMessageAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic_and_user_and_lastMessageAt", [
      "clinicId",
      "userId",
      "lastMessageAt",
    ])
    .index("by_clinic_and_lastMessageAt", ["clinicId", "lastMessageAt"]),

  aiMessages: defineTable({
    clinicId: v.id("clinics"),
    conversationId: v.id("aiConversations"),
    role: aiMessageRoleValidator,
    content: v.string(),
    toolCalls: v.optional(v.array(aiToolCallValidator)),
    toolName: v.optional(v.string()),
    toolCallId: v.optional(v.string()),
    promptTokens: v.optional(v.number()),
    completionTokens: v.optional(v.number()),
    totalTokens: v.optional(v.number()),
    model: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_conversation_and_createdAt", ["conversationId", "createdAt"])
    .index("by_clinic", ["clinicId"]),

  aiActionLog: defineTable({
    clinicId: v.id("clinics"),
    userId: v.id("users"),
    conversationId: v.optional(v.id("aiConversations")),
    messageId: v.optional(v.id("aiMessages")),
    toolName: v.string(),
    argumentsJson: v.string(),
    result: aiActionResultValidator,
    resultSummary: v.optional(v.string()),
    errorCode: v.optional(v.string()),
    entityType: v.optional(v.string()),
    entityId: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_clinic_and_createdAt", ["clinicId", "createdAt"])
    .index("by_user_and_createdAt", ["userId", "createdAt"])
    .index("by_conversation", ["conversationId"]),

  aiTokenUsage: defineTable({
    clinicId: v.id("clinics"),
    periodStart: v.number(),
    periodEnd: v.number(),
    promptTokens: v.number(),
    completionTokens: v.number(),
    totalTokens: v.number(),
    costEstimateCents: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clinic_and_period", ["clinicId", "periodStart"])
    .index("by_clinic_and_periodEnd", ["clinicId", "periodEnd"]),

  aiTokenTopUps: defineTable({
    clinicId: v.id("clinics"),
    purchasedByUserId: v.id("users"),
    pack: aiTopUpPackValidator,
    tokens: v.number(),
    tokensRemaining: v.number(),
    priceCents: v.number(),
    currency: v.string(),
    status: aiTopUpStatusValidator,
    stripeCheckoutSessionId: v.optional(v.string()),
    stripePaymentIntentId: v.optional(v.string()),
    createdAt: v.number(),
    completedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_clinic_and_status", ["clinicId", "status"])
    .index("by_clinic_and_createdAt", ["clinicId", "createdAt"])
    .index("by_stripe_session", ["stripeCheckoutSessionId"]),

  aiSettings: defineTable({
    clinicId: v.id("clinics"),
    autoExecuteSafeWrites: v.boolean(),
    allowExternalProviders: v.boolean(),
    saveVoiceTranscripts: v.boolean(),
    redactPii: v.boolean(),
    voiceLocale: v.optional(v.string()),
    updatedAt: v.number(),
    updatedByUserId: v.optional(v.id("users")),
  }).index("by_clinic", ["clinicId"]),

  aiRateLimitBuckets: defineTable({
    userId: v.id("users"),
    bucket: v.string(),
    tokens: v.number(),
    refilledAt: v.number(),
  }).index("by_user_and_bucket", ["userId", "bucket"]),
});
