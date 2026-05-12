/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accountDeletion from "../accountDeletion.js";
import type * as adminUsers from "../adminUsers.js";
import type * as aiAssistant from "../aiAssistant.js";
import type * as allergies from "../allergies.js";
import type * as auth from "../auth.js";
import type * as branches from "../branches.js";
import type * as bugReports from "../bugReports.js";
import type * as clinicMembers from "../clinicMembers.js";
import type * as clinicOverview from "../clinicOverview.js";
import type * as clinics from "../clinics.js";
import type * as commandPalette from "../commandPalette.js";
import type * as dashboard from "../dashboard.js";
import type * as dentists from "../dentists.js";
import type * as expenses from "../expenses.js";
import type * as exports from "../exports.js";
import type * as families from "../families.js";
import type * as functions from "../functions.js";
import type * as http from "../http.js";
import type * as internal_actionContext from "../internal/actionContext.js";
import type * as internal_ai from "../internal/ai.js";
import type * as internal_auth from "../internal/auth.js";
import type * as internal_bugReports from "../internal/bugReports.js";
import type * as internal_demoData from "../internal/demoData.js";
import type * as internal_devUsers from "../internal/devUsers.js";
import type * as internal_exports from "../internal/exports.js";
import type * as internal_migrations from "../internal/migrations.js";
import type * as internal_rbac from "../internal/rbac.js";
import type * as internal_s3Cleanup from "../internal/s3Cleanup.js";
import type * as internal_uploadsActions from "../internal/uploadsActions.js";
import type * as internal_userAvatars from "../internal/userAvatars.js";
import type * as internal_visits from "../internal/visits.js";
import type * as invitations from "../invitations.js";
import type * as invoices from "../invoices.js";
import type * as lib_ai_index from "../lib/ai/index.js";
import type * as lib_ai_provider from "../lib/ai/provider.js";
import type * as lib_ai_providers_ollama from "../lib/ai/providers/ollama.js";
import type * as lib_ai_providers_openai from "../lib/ai/providers/openai.js";
import type * as lib_ai_providers_openaiCompatible from "../lib/ai/providers/openaiCompatible.js";
import type * as lib_ai_quota from "../lib/ai/quota.js";
import type * as lib_ai_rateLimit from "../lib/ai/rateLimit.js";
import type * as lib_ai_schemaValidators from "../lib/ai/schemaValidators.js";
import type * as lib_ai_systemPrompt from "../lib/ai/systemPrompt.js";
import type * as lib_ai_tools_billing from "../lib/ai/tools/billing.js";
import type * as lib_ai_tools_clinic from "../lib/ai/tools/clinic.js";
import type * as lib_ai_tools_inventory from "../lib/ai/tools/inventory.js";
import type * as lib_ai_tools_patients from "../lib/ai/tools/patients.js";
import type * as lib_ai_tools_registry from "../lib/ai/tools/registry.js";
import type * as lib_ai_tools_types from "../lib/ai/tools/types.js";
import type * as lib_ai_tools_validate from "../lib/ai/tools/validate.js";
import type * as lib_ai_tools_visits from "../lib/ai/tools/visits.js";
import type * as lib_clinical from "../lib/clinical.js";
import type * as lib_email_ses from "../lib/email/ses.js";
import type * as lib_email_templates from "../lib/email/templates.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_invoiceDisplay from "../lib/invoiceDisplay.js";
import type * as lib_listing from "../lib/listing.js";
import type * as lib_naabBackendVersion from "../lib/naabBackendVersion.js";
import type * as lib_rbac_catalog from "../lib/rbac/catalog.js";
import type * as lib_rbac_constants from "../lib/rbac/constants.js";
import type * as lib_s3 from "../lib/s3.js";
import type * as lib_s3Keys from "../lib/s3Keys.js";
import type * as lib_subscriptions from "../lib/subscriptions.js";
import type * as lib_validators from "../lib/validators.js";
import type * as medicines from "../medicines.js";
import type * as memberPermissions from "../memberPermissions.js";
import type * as model_auth_google from "../model/auth/google.js";
import type * as model_auth_password from "../model/auth/password.js";
import type * as model_auth_sesOtp from "../model/auth/sesOtp.js";
import type * as model_authz_dentist from "../model/authz/dentist.js";
import type * as model_authz_memberContext from "../model/authz/memberContext.js";
import type * as model_authz_membership from "../model/authz/membership.js";
import type * as model_authz_owned from "../model/authz/owned.js";
import type * as model_authz_patients from "../model/authz/patients.js";
import type * as model_authz_permissionCatalog from "../model/authz/permissionCatalog.js";
import type * as model_authz_permissions from "../model/authz/permissions.js";
import type * as model_authz_rbacSeed from "../model/authz/rbacSeed.js";
import type * as model_authz_rolePermissions from "../model/authz/rolePermissions.js";
import type * as model_authz_roles from "../model/authz/roles.js";
import type * as model_billing_invoicePayer from "../model/billing/invoicePayer.js";
import type * as model_billing_invoices from "../model/billing/invoices.js";
import type * as model_billing_ledger from "../model/billing/ledger.js";
import type * as model_billing_recompute from "../model/billing/recompute.js";
import type * as model_billing_refunds from "../model/billing/refunds.js";
import type * as model_branches from "../model/branches.js";
import type * as model_bugReports_notion from "../model/bugReports/notion.js";
import type * as model_cascade_branches from "../model/cascade/branches.js";
import type * as model_cascade_families from "../model/cascade/families.js";
import type * as model_cascade_patients from "../model/cascade/patients.js";
import type * as model_cascade_treatmentPlans from "../model/cascade/treatmentPlans.js";
import type * as model_cascade_visits from "../model/cascade/visits.js";
import type * as model_clinicOwnership from "../model/clinicOwnership.js";
import type * as model_clinical_common from "../model/clinical/common.js";
import type * as model_clinical_records from "../model/clinical/records.js";
import type * as model_dentistProfile from "../model/dentistProfile.js";
import type * as model_inventory_stock from "../model/inventory/stock.js";
import type * as model_invitations from "../model/invitations.js";
import type * as model_notifications from "../model/notifications.js";
import type * as model_patientActivity from "../model/patientActivity.js";
import type * as model_readModels from "../model/readModels.js";
import type * as model_storage from "../model/storage.js";
import type * as model_subscriptions from "../model/subscriptions.js";
import type * as model_superAdminBootstrap from "../model/superAdminBootstrap.js";
import type * as model_userPreferences from "../model/userPreferences.js";
import type * as model_users from "../model/users.js";
import type * as notifications from "../notifications.js";
import type * as patientAllergies from "../patientAllergies.js";
import type * as patientAttachments from "../patientAttachments.js";
import type * as patientLedger from "../patientLedger.js";
import type * as patients from "../patients.js";
import type * as paymentRefunds from "../paymentRefunds.js";
import type * as payments from "../payments.js";
import type * as prescriptionTemplates from "../prescriptionTemplates.js";
import type * as prescriptions from "../prescriptions.js";
import type * as roles from "../roles.js";
import type * as savedFilters from "../savedFilters.js";
import type * as settings from "../settings.js";
import type * as stockItems from "../stockItems.js";
import type * as subscriptions from "../subscriptions.js";
import type * as treasury from "../treasury.js";
import type * as treatmentPlans from "../treatmentPlans.js";
import type * as treatments from "../treatments.js";
import type * as uploads from "../uploads.js";
import type * as userPreferences from "../userPreferences.js";
import type * as users from "../users.js";
import type * as visits from "../visits.js";
import type * as waitlist from "../waitlist.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accountDeletion: typeof accountDeletion;
  adminUsers: typeof adminUsers;
  aiAssistant: typeof aiAssistant;
  allergies: typeof allergies;
  auth: typeof auth;
  branches: typeof branches;
  bugReports: typeof bugReports;
  clinicMembers: typeof clinicMembers;
  clinicOverview: typeof clinicOverview;
  clinics: typeof clinics;
  commandPalette: typeof commandPalette;
  dashboard: typeof dashboard;
  dentists: typeof dentists;
  expenses: typeof expenses;
  exports: typeof exports;
  families: typeof families;
  functions: typeof functions;
  http: typeof http;
  "internal/actionContext": typeof internal_actionContext;
  "internal/ai": typeof internal_ai;
  "internal/auth": typeof internal_auth;
  "internal/bugReports": typeof internal_bugReports;
  "internal/demoData": typeof internal_demoData;
  "internal/devUsers": typeof internal_devUsers;
  "internal/exports": typeof internal_exports;
  "internal/migrations": typeof internal_migrations;
  "internal/rbac": typeof internal_rbac;
  "internal/s3Cleanup": typeof internal_s3Cleanup;
  "internal/uploadsActions": typeof internal_uploadsActions;
  "internal/userAvatars": typeof internal_userAvatars;
  "internal/visits": typeof internal_visits;
  invitations: typeof invitations;
  invoices: typeof invoices;
  "lib/ai/index": typeof lib_ai_index;
  "lib/ai/provider": typeof lib_ai_provider;
  "lib/ai/providers/ollama": typeof lib_ai_providers_ollama;
  "lib/ai/providers/openai": typeof lib_ai_providers_openai;
  "lib/ai/providers/openaiCompatible": typeof lib_ai_providers_openaiCompatible;
  "lib/ai/quota": typeof lib_ai_quota;
  "lib/ai/rateLimit": typeof lib_ai_rateLimit;
  "lib/ai/schemaValidators": typeof lib_ai_schemaValidators;
  "lib/ai/systemPrompt": typeof lib_ai_systemPrompt;
  "lib/ai/tools/billing": typeof lib_ai_tools_billing;
  "lib/ai/tools/clinic": typeof lib_ai_tools_clinic;
  "lib/ai/tools/inventory": typeof lib_ai_tools_inventory;
  "lib/ai/tools/patients": typeof lib_ai_tools_patients;
  "lib/ai/tools/registry": typeof lib_ai_tools_registry;
  "lib/ai/tools/types": typeof lib_ai_tools_types;
  "lib/ai/tools/validate": typeof lib_ai_tools_validate;
  "lib/ai/tools/visits": typeof lib_ai_tools_visits;
  "lib/clinical": typeof lib_clinical;
  "lib/email/ses": typeof lib_email_ses;
  "lib/email/templates": typeof lib_email_templates;
  "lib/errors": typeof lib_errors;
  "lib/invoiceDisplay": typeof lib_invoiceDisplay;
  "lib/listing": typeof lib_listing;
  "lib/naabBackendVersion": typeof lib_naabBackendVersion;
  "lib/rbac/catalog": typeof lib_rbac_catalog;
  "lib/rbac/constants": typeof lib_rbac_constants;
  "lib/s3": typeof lib_s3;
  "lib/s3Keys": typeof lib_s3Keys;
  "lib/subscriptions": typeof lib_subscriptions;
  "lib/validators": typeof lib_validators;
  medicines: typeof medicines;
  memberPermissions: typeof memberPermissions;
  "model/auth/google": typeof model_auth_google;
  "model/auth/password": typeof model_auth_password;
  "model/auth/sesOtp": typeof model_auth_sesOtp;
  "model/authz/dentist": typeof model_authz_dentist;
  "model/authz/memberContext": typeof model_authz_memberContext;
  "model/authz/membership": typeof model_authz_membership;
  "model/authz/owned": typeof model_authz_owned;
  "model/authz/patients": typeof model_authz_patients;
  "model/authz/permissionCatalog": typeof model_authz_permissionCatalog;
  "model/authz/permissions": typeof model_authz_permissions;
  "model/authz/rbacSeed": typeof model_authz_rbacSeed;
  "model/authz/rolePermissions": typeof model_authz_rolePermissions;
  "model/authz/roles": typeof model_authz_roles;
  "model/billing/invoicePayer": typeof model_billing_invoicePayer;
  "model/billing/invoices": typeof model_billing_invoices;
  "model/billing/ledger": typeof model_billing_ledger;
  "model/billing/recompute": typeof model_billing_recompute;
  "model/billing/refunds": typeof model_billing_refunds;
  "model/branches": typeof model_branches;
  "model/bugReports/notion": typeof model_bugReports_notion;
  "model/cascade/branches": typeof model_cascade_branches;
  "model/cascade/families": typeof model_cascade_families;
  "model/cascade/patients": typeof model_cascade_patients;
  "model/cascade/treatmentPlans": typeof model_cascade_treatmentPlans;
  "model/cascade/visits": typeof model_cascade_visits;
  "model/clinicOwnership": typeof model_clinicOwnership;
  "model/clinical/common": typeof model_clinical_common;
  "model/clinical/records": typeof model_clinical_records;
  "model/dentistProfile": typeof model_dentistProfile;
  "model/inventory/stock": typeof model_inventory_stock;
  "model/invitations": typeof model_invitations;
  "model/notifications": typeof model_notifications;
  "model/patientActivity": typeof model_patientActivity;
  "model/readModels": typeof model_readModels;
  "model/storage": typeof model_storage;
  "model/subscriptions": typeof model_subscriptions;
  "model/superAdminBootstrap": typeof model_superAdminBootstrap;
  "model/userPreferences": typeof model_userPreferences;
  "model/users": typeof model_users;
  notifications: typeof notifications;
  patientAllergies: typeof patientAllergies;
  patientAttachments: typeof patientAttachments;
  patientLedger: typeof patientLedger;
  patients: typeof patients;
  paymentRefunds: typeof paymentRefunds;
  payments: typeof payments;
  prescriptionTemplates: typeof prescriptionTemplates;
  prescriptions: typeof prescriptions;
  roles: typeof roles;
  savedFilters: typeof savedFilters;
  settings: typeof settings;
  stockItems: typeof stockItems;
  subscriptions: typeof subscriptions;
  treasury: typeof treasury;
  treatmentPlans: typeof treatmentPlans;
  treatments: typeof treatments;
  uploads: typeof uploads;
  userPreferences: typeof userPreferences;
  users: typeof users;
  visits: typeof visits;
  waitlist: typeof waitlist;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
