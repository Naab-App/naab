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
import type * as internal_auth from "../internal/auth.js";
import type * as internal_bugReports from "../internal/bugReports.js";
import type * as internal_exports from "../internal/exports.js";
import type * as internal_financialAggregates from "../internal/financialAggregates.js";
import type * as internal_migrations from "../internal/migrations.js";
import type * as internal_rbac from "../internal/rbac.js";
import type * as internal_uploadsActions from "../internal/uploadsActions.js";
import type * as internal_userAvatars from "../internal/userAvatars.js";
import type * as internal_warmup from "../internal/warmup.js";
import type * as invitations from "../invitations.js";
import type * as invoices from "../invoices.js";
import type * as lib_clinical from "../lib/clinical.js";
import type * as lib_email_ses from "../lib/email/ses.js";
import type * as lib_email_templates from "../lib/email/templates.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_hash from "../lib/hash.js";
import type * as lib_listing from "../lib/listing.js";
import type * as lib_naabBackendVersion from "../lib/naabBackendVersion.js";
import type * as lib_pagination from "../lib/pagination.js";
import type * as lib_rbac_constants from "../lib/rbac/constants.js";
import type * as lib_s3 from "../lib/s3.js";
import type * as lib_s3Keys from "../lib/s3Keys.js";
import type * as lib_subscriptions from "../lib/subscriptions.js";
import type * as lib_time from "../lib/time.js";
import type * as lib_validators from "../lib/validators.js";
import type * as medicines from "../medicines.js";
import type * as memberPermissions from "../memberPermissions.js";
import type * as model_auth_google from "../model/auth/google.js";
import type * as model_auth_impersonation from "../model/auth/impersonation.js";
import type * as model_auth_params from "../model/auth/params.js";
import type * as model_auth_password from "../model/auth/password.js";
import type * as model_auth_passwordChange from "../model/auth/passwordChange.js";
import type * as model_auth_recycleUnverifiedSignup from "../model/auth/recycleUnverifiedSignup.js";
import type * as model_auth_sesOtp from "../model/auth/sesOtp.js";
import type * as model_authz_dentist from "../model/authz/dentist.js";
import type * as model_authz_memberContext from "../model/authz/memberContext.js";
import type * as model_authz_memberPermissions from "../model/authz/memberPermissions.js";
import type * as model_authz_membership from "../model/authz/membership.js";
import type * as model_authz_owned from "../model/authz/owned.js";
import type * as model_authz_patientAccess from "../model/authz/patientAccess.js";
import type * as model_authz_patients from "../model/authz/patients.js";
import type * as model_authz_permissionCatalog from "../model/authz/permissionCatalog.js";
import type * as model_authz_permissions from "../model/authz/permissions.js";
import type * as model_authz_rbacSeed from "../model/authz/rbacSeed.js";
import type * as model_authz_rolePermissions from "../model/authz/rolePermissions.js";
import type * as model_authz_roles from "../model/authz/roles.js";
import type * as model_billing_invoiceListing from "../model/billing/invoiceListing.js";
import type * as model_billing_invoicePayer from "../model/billing/invoicePayer.js";
import type * as model_billing_invoiceSearch from "../model/billing/invoiceSearch.js";
import type * as model_billing_invoices from "../model/billing/invoices.js";
import type * as model_billing_ledger from "../model/billing/ledger.js";
import type * as model_billing_payments from "../model/billing/payments.js";
import type * as model_billing_recompute from "../model/billing/recompute.js";
import type * as model_billing_refunds from "../model/billing/refunds.js";
import type * as model_branches from "../model/branches.js";
import type * as model_bugReports_notion from "../model/bugReports/notion.js";
import type * as model_bugReports_notionClient from "../model/bugReports/notionClient.js";
import type * as model_cascade_treatmentPlans from "../model/cascade/treatmentPlans.js";
import type * as model_cascade_visits from "../model/cascade/visits.js";
import type * as model_clinical_common from "../model/clinical/common.js";
import type * as model_clinical_records from "../model/clinical/records.js";
import type * as model_clinics from "../model/clinics.js";
import type * as model_commandPalette_search from "../model/commandPalette/search.js";
import type * as model_dashboard_cashFlow from "../model/dashboard/cashFlow.js";
import type * as model_dashboard_financial from "../model/dashboard/financial.js";
import type * as model_dashboard_patients from "../model/dashboard/patients.js";
import type * as model_dashboard_periods from "../model/dashboard/periods.js";
import type * as model_dashboard_stock from "../model/dashboard/stock.js";
import type * as model_dashboard_todayVisits from "../model/dashboard/todayVisits.js";
import type * as model_dentistProfile from "../model/dentistProfile.js";
import type * as model_dentists from "../model/dentists.js";
import type * as model_expenses from "../model/expenses.js";
import type * as model_exportFileFormats from "../model/exportFileFormats.js";
import type * as model_exportGeneration from "../model/exportGeneration.js";
import type * as model_exportJobs from "../model/exportJobs.js";
import type * as model_families from "../model/families.js";
import type * as model_financialAggregates from "../model/financialAggregates.js";
import type * as model_inventory_stock from "../model/inventory/stock.js";
import type * as model_inventory_stockItems from "../model/inventory/stockItems.js";
import type * as model_invitations from "../model/invitations.js";
import type * as model_medicines from "../model/medicines.js";
import type * as model_notifications from "../model/notifications.js";
import type * as model_notifications_inbox from "../model/notifications/inbox.js";
import type * as model_patientActivity from "../model/patientActivity.js";
import type * as model_patientAllergies from "../model/patientAllergies.js";
import type * as model_patientAttachments from "../model/patientAttachments.js";
import type * as model_patientSearch from "../model/patientSearch.js";
import type * as model_patients from "../model/patients.js";
import type * as model_perf from "../model/perf.js";
import type * as model_phone from "../model/phone.js";
import type * as model_readModels from "../model/readModels.js";
import type * as model_savedFilters from "../model/savedFilters.js";
import type * as model_searchText from "../model/searchText.js";
import type * as model_settings from "../model/settings.js";
import type * as model_staffSearch from "../model/staffSearch.js";
import type * as model_storage from "../model/storage.js";
import type * as model_subscriptions from "../model/subscriptions.js";
import type * as model_superAdminBootstrap from "../model/superAdminBootstrap.js";
import type * as model_treasury from "../model/treasury.js";
import type * as model_treatmentPlans from "../model/treatmentPlans.js";
import type * as model_treatments from "../model/treatments.js";
import type * as model_uploads from "../model/uploads.js";
import type * as model_userPreferences from "../model/userPreferences.js";
import type * as model_users from "../model/users.js";
import type * as model_users_validators from "../model/users/validators.js";
import type * as model_visits_detailedList from "../model/visits/detailedList.js";
import type * as model_visits_records from "../model/visits/records.js";
import type * as model_visits_visibility from "../model/visits/visibility.js";
import type * as model_warmup_adminHandlers from "../model/warmup/adminHandlers.js";
import type * as model_warmup_clinicContext from "../model/warmup/clinicContext.js";
import type * as model_warmup_collect from "../model/warmup/collect.js";
import type * as model_warmup_defaults from "../model/warmup/defaults.js";
import type * as model_warmup_handlers from "../model/warmup/handlers.js";
import type * as model_warmup_paths from "../model/warmup/paths.js";
import type * as model_warmup_refs from "../model/warmup/refs.js";
import type * as model_warmup_runner from "../model/warmup/runner.js";
import type * as model_warmup_types from "../model/warmup/types.js";
import type * as notifications from "../notifications.js";
import type * as patientAllergies from "../patientAllergies.js";
import type * as patientAttachments from "../patientAttachments.js";
import type * as patients from "../patients.js";
import type * as payments from "../payments.js";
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
import type * as warmup from "../warmup.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accountDeletion: typeof accountDeletion;
  adminUsers: typeof adminUsers;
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
  "internal/auth": typeof internal_auth;
  "internal/bugReports": typeof internal_bugReports;
  "internal/exports": typeof internal_exports;
  "internal/financialAggregates": typeof internal_financialAggregates;
  "internal/migrations": typeof internal_migrations;
  "internal/rbac": typeof internal_rbac;
  "internal/uploadsActions": typeof internal_uploadsActions;
  "internal/userAvatars": typeof internal_userAvatars;
  "internal/warmup": typeof internal_warmup;
  invitations: typeof invitations;
  invoices: typeof invoices;
  "lib/clinical": typeof lib_clinical;
  "lib/email/ses": typeof lib_email_ses;
  "lib/email/templates": typeof lib_email_templates;
  "lib/errors": typeof lib_errors;
  "lib/hash": typeof lib_hash;
  "lib/listing": typeof lib_listing;
  "lib/naabBackendVersion": typeof lib_naabBackendVersion;
  "lib/pagination": typeof lib_pagination;
  "lib/rbac/constants": typeof lib_rbac_constants;
  "lib/s3": typeof lib_s3;
  "lib/s3Keys": typeof lib_s3Keys;
  "lib/subscriptions": typeof lib_subscriptions;
  "lib/time": typeof lib_time;
  "lib/validators": typeof lib_validators;
  medicines: typeof medicines;
  memberPermissions: typeof memberPermissions;
  "model/auth/google": typeof model_auth_google;
  "model/auth/impersonation": typeof model_auth_impersonation;
  "model/auth/params": typeof model_auth_params;
  "model/auth/password": typeof model_auth_password;
  "model/auth/passwordChange": typeof model_auth_passwordChange;
  "model/auth/recycleUnverifiedSignup": typeof model_auth_recycleUnverifiedSignup;
  "model/auth/sesOtp": typeof model_auth_sesOtp;
  "model/authz/dentist": typeof model_authz_dentist;
  "model/authz/memberContext": typeof model_authz_memberContext;
  "model/authz/memberPermissions": typeof model_authz_memberPermissions;
  "model/authz/membership": typeof model_authz_membership;
  "model/authz/owned": typeof model_authz_owned;
  "model/authz/patientAccess": typeof model_authz_patientAccess;
  "model/authz/patients": typeof model_authz_patients;
  "model/authz/permissionCatalog": typeof model_authz_permissionCatalog;
  "model/authz/permissions": typeof model_authz_permissions;
  "model/authz/rbacSeed": typeof model_authz_rbacSeed;
  "model/authz/rolePermissions": typeof model_authz_rolePermissions;
  "model/authz/roles": typeof model_authz_roles;
  "model/billing/invoiceListing": typeof model_billing_invoiceListing;
  "model/billing/invoicePayer": typeof model_billing_invoicePayer;
  "model/billing/invoiceSearch": typeof model_billing_invoiceSearch;
  "model/billing/invoices": typeof model_billing_invoices;
  "model/billing/ledger": typeof model_billing_ledger;
  "model/billing/payments": typeof model_billing_payments;
  "model/billing/recompute": typeof model_billing_recompute;
  "model/billing/refunds": typeof model_billing_refunds;
  "model/branches": typeof model_branches;
  "model/bugReports/notion": typeof model_bugReports_notion;
  "model/bugReports/notionClient": typeof model_bugReports_notionClient;
  "model/cascade/treatmentPlans": typeof model_cascade_treatmentPlans;
  "model/cascade/visits": typeof model_cascade_visits;
  "model/clinical/common": typeof model_clinical_common;
  "model/clinical/records": typeof model_clinical_records;
  "model/clinics": typeof model_clinics;
  "model/commandPalette/search": typeof model_commandPalette_search;
  "model/dashboard/cashFlow": typeof model_dashboard_cashFlow;
  "model/dashboard/financial": typeof model_dashboard_financial;
  "model/dashboard/patients": typeof model_dashboard_patients;
  "model/dashboard/periods": typeof model_dashboard_periods;
  "model/dashboard/stock": typeof model_dashboard_stock;
  "model/dashboard/todayVisits": typeof model_dashboard_todayVisits;
  "model/dentistProfile": typeof model_dentistProfile;
  "model/dentists": typeof model_dentists;
  "model/expenses": typeof model_expenses;
  "model/exportFileFormats": typeof model_exportFileFormats;
  "model/exportGeneration": typeof model_exportGeneration;
  "model/exportJobs": typeof model_exportJobs;
  "model/families": typeof model_families;
  "model/financialAggregates": typeof model_financialAggregates;
  "model/inventory/stock": typeof model_inventory_stock;
  "model/inventory/stockItems": typeof model_inventory_stockItems;
  "model/invitations": typeof model_invitations;
  "model/medicines": typeof model_medicines;
  "model/notifications": typeof model_notifications;
  "model/notifications/inbox": typeof model_notifications_inbox;
  "model/patientActivity": typeof model_patientActivity;
  "model/patientAllergies": typeof model_patientAllergies;
  "model/patientAttachments": typeof model_patientAttachments;
  "model/patientSearch": typeof model_patientSearch;
  "model/patients": typeof model_patients;
  "model/perf": typeof model_perf;
  "model/phone": typeof model_phone;
  "model/readModels": typeof model_readModels;
  "model/savedFilters": typeof model_savedFilters;
  "model/searchText": typeof model_searchText;
  "model/settings": typeof model_settings;
  "model/staffSearch": typeof model_staffSearch;
  "model/storage": typeof model_storage;
  "model/subscriptions": typeof model_subscriptions;
  "model/superAdminBootstrap": typeof model_superAdminBootstrap;
  "model/treasury": typeof model_treasury;
  "model/treatmentPlans": typeof model_treatmentPlans;
  "model/treatments": typeof model_treatments;
  "model/uploads": typeof model_uploads;
  "model/userPreferences": typeof model_userPreferences;
  "model/users": typeof model_users;
  "model/users/validators": typeof model_users_validators;
  "model/visits/detailedList": typeof model_visits_detailedList;
  "model/visits/records": typeof model_visits_records;
  "model/visits/visibility": typeof model_visits_visibility;
  "model/warmup/adminHandlers": typeof model_warmup_adminHandlers;
  "model/warmup/clinicContext": typeof model_warmup_clinicContext;
  "model/warmup/collect": typeof model_warmup_collect;
  "model/warmup/defaults": typeof model_warmup_defaults;
  "model/warmup/handlers": typeof model_warmup_handlers;
  "model/warmup/paths": typeof model_warmup_paths;
  "model/warmup/refs": typeof model_warmup_refs;
  "model/warmup/runner": typeof model_warmup_runner;
  "model/warmup/types": typeof model_warmup_types;
  notifications: typeof notifications;
  patientAllergies: typeof patientAllergies;
  patientAttachments: typeof patientAttachments;
  patients: typeof patients;
  payments: typeof payments;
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
  warmup: typeof warmup;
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
