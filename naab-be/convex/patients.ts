import { v } from "convex/values";
import { selectNextFamilyHeadPatientId } from "@naab/shared/family-head";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { assertConfiguredPublicAssetUrl } from "./lib/s3";
import { patientGenderValidator, type PatientGender } from "./lib/clinical";
import {
  type BackendFilterRule,
  buildMeta,
  clampLimit,
  clampPage,
  isDefined,
  matchesBooleanRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
} from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { requireDentistForClinic } from "./model/authz/dentist";
import {
  canReadAllPatients,
  canAccessPatient,
  filterAccessiblePatients,
  requireAccessiblePatient,
} from "./model/authz/patients";
import { syncPatientAccess } from "./model/authz/patientAccess";
import {
  buildWindowedMeta,
  pageWindowOffset,
  pageWindowReadLimit,
} from "./lib/pagination";
import { hasPermission } from "./model/authz/permissions";
import {
  appendLedgerEntry,
  getPatientLedgerBalance,
} from "./model/billing/ledger";
import { refreshInvoiceSearchTextForPatient } from "./model/billing/invoiceSearch";
import { cascadeDeletePatient } from "./model/cascade/patients";
import {
  generatePatientLinkCode,
  generatePatientLinkToken,
  now,
} from "./model/clinical/common";
import { buildPatientSearchText } from "./model/patientSearch";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";
import { requireFamily } from "./model/clinical/records";
import {
  matchesPatientActivity,
  patientActivityFilterValidator,
} from "./model/patientActivity";

type PatientReadCtx = Pick<QueryCtx | MutationCtx, "db">;

type PatientSortBy =
  | "createdAt"
  | "fullName"
  | "familyName"
  | "gender"
  | "phone"
  | "totalInvoiced"
  | "totalPaid"
  | "totalUnpaid"
  | "availableBalance"
  | "isActive"
  | "lastVisitAt";

function requirePatientBalanceRefundPermission(ctx: {
  permissions: ReadonlySet<string>;
  dentistId: Id<"dentists"> | null;
}) {
  const canRefundOtherInvoices =
    hasPermission(ctx.permissions, PERMISSIONS.OTHER_INVOICES_UPDATE) ||
    hasPermission(ctx.permissions, PERMISSIONS.OTHER_INVOICES_DELETE);
  const canRefundOwnInvoices =
    ctx.dentistId !== null &&
    (hasPermission(ctx.permissions, PERMISSIONS.MY_INVOICES_UPDATE) ||
      hasPermission(ctx.permissions, PERMISSIONS.MY_INVOICES_DELETE));

  if (!canRefundOtherInvoices && !canRefundOwnInvoices) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

interface PatientFamilyDto {
  id: Id<"families">;
  name: string | null;
}

interface PatientAllergyDto {
  id: Id<"patientAllergies">;
  allergyId: Id<"allergies">;
  name: string;
  description: string | null;
  dangerLevel: "danger" | "normal";
}

interface PatientDto {
  id: Id<"patients">;
  customId: string | null;
  fullName: string;
  phone: string | null;
  email: string | null;
  dateOfBirth: string | null;
  age: number | null;
  gender: PatientGender | null;
  isChild: boolean;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  photoUrl: string | null;
  notes: string | null;
  familyId: Id<"families"> | null;
  family: PatientFamilyDto | null;
  primaryDentistId: Id<"dentists"> | null;
  userId: Id<"users"> | null;
  createdByUserId: Id<"users"> | null;
  organizationId: Id<"clinics">;
  linkCode: string;
  linkToken: string;
  isActive: boolean;
  balance: number;
  totalInvoiced: number;
  totalPaid: number;
  totalUnpaid: number;
  availableBalance: number;
  visitCount: number;
  lastVisitAt: string | null;
  allergies: PatientAllergyDto[];
  hasDangerAllergy: boolean;
  createdAt: string;
  updatedAt: string;
}

function toIsoString(timestamp: number | undefined): string | null {
  return typeof timestamp === "number"
    ? new Date(timestamp).toISOString()
    : null;
}

function calcAge(
  dateOfBirth: string | undefined,
  referenceTimestamp: number,
): number | null {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date(referenceTimestamp);
  let age = today.getFullYear() - dob.getFullYear();
  const month = today.getMonth() - dob.getMonth();
  if (month < 0 || (month === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}

async function toPatientDto(
  ctx: PatientReadCtx,
  patient: Doc<"patients">,
  referenceTimestamp: number,
): Promise<PatientDto> {
  const [family, allergyLinks] = await Promise.all([
    patient.familyId ? ctx.db.get(patient.familyId) : null,
    ctx.db
      .query("patientAllergies")
      .withIndex("by_patient", (q) => q.eq("patientId", patient._id))
      .collect(),
  ]);

  const livePatientAllergies = allergyLinks.filter(
    (link) => link.deletedAt === undefined,
  );

  const allergyDocs = await Promise.all(
    livePatientAllergies.map((link) => ctx.db.get(link.allergyId)),
  );

  const allergies: PatientAllergyDto[] = livePatientAllergies
    .map((link, index) => {
      const allergy = allergyDocs[index];
      if (!allergy || allergy.deletedAt !== undefined) {
        return null;
      }

      return {
        id: link._id,
        allergyId: allergy._id,
        name: allergy.name,
        description: allergy.description ?? null,
        dangerLevel: allergy.dangerLevel ?? "normal",
      };
    })
    .filter(isDefined);

  const hasDangerAllergy = allergies.some(
    (entry) => entry.dangerLevel === "danger",
  );

  return {
    id: patient._id,
    customId: patient.customId ?? null,
    fullName: patient.fullName,
    phone: patient.phone ?? null,
    email: patient.email ?? null,
    dateOfBirth: patient.dateOfBirth ?? null,
    age: calcAge(patient.dateOfBirth, referenceTimestamp),
    gender: patient.gender ?? null,
    isChild: patient.isChild ?? false,
    address: patient.address ?? null,
    city: patient.city ?? null,
    state: patient.state ?? null,
    postalCode: patient.postalCode ?? null,
    country: patient.country ?? null,
    photoUrl: patient.photoUrl ?? null,
    notes: patient.notes ?? null,
    familyId: patient.familyId ?? null,
    family: family ? { id: family._id, name: family.name ?? null } : null,
    primaryDentistId: patient.primaryDentistId ?? null,
    userId: patient.userId ?? null,
    createdByUserId: patient.createdByUserId ?? null,
    organizationId: patient.clinicId,
    linkCode: patient.linkCode,
    linkToken: patient.linkToken,
    isActive: patient.deletedAt === undefined,
    balance: patient.balance,
    totalInvoiced: patient.totalInvoiced,
    totalPaid: patient.totalPaid,
    totalUnpaid: patient.totalUnpaid,
    availableBalance: Math.max(patient.balance, 0),
    visitCount: patient.visitCount,
    lastVisitAt: toIsoString(patient.lastVisitAt),
    allergies,
    hasDangerAllergy,
    createdAt: new Date(patient.createdAt).toISOString(),
    updatedAt: new Date(patient.updatedAt).toISOString(),
  };
}

function matchesTextSearch(
  patient: Doc<"patients">,
  search: string | undefined,
): boolean {
  const needle = normalizeSearchTerm(search);
  if (needle === null) return true;

  return searchTextIncludes(
    patient.searchText ?? buildPatientSearchText(patient),
    needle,
  );
}

async function selectNextFamilyHeadIdAfterPatientLeaves(
  ctx: PatientReadCtx,
  familyId: Id<"families">,
  leavingPatientId: Id<"patients">,
): Promise<Id<"patients"> | undefined> {
  const members = await ctx.db
    .query("patients")
    .withIndex("by_family", (q) => q.eq("familyId", familyId))
    .collect();

  const nextPatientId = selectNextFamilyHeadPatientId(
    members
      .filter(
        (member) =>
          member.deletedAt === undefined && member._id !== leavingPatientId,
      )
      .map((member) => ({
        id: member._id,
        fullName: member.fullName,
      })),
  );

  return nextPatientId ? (nextPatientId as Id<"patients">) : undefined;
}

function applyActiveFilter(
  patient: Doc<"patients">,
  isActive: boolean | undefined,
  includeInactive: boolean | undefined,
): boolean {
  const patientActive = patient.deletedAt === undefined;
  if (isActive === undefined) {
    return includeInactive === true || patientActive;
  }

  return patientActive === isActive;
}

function applyGenderFilter(
  patient: Doc<"patients">,
  gender: PatientGender | undefined,
): boolean {
  if (!gender) return true;

  return patient.gender === gender;
}

function applyDentistFilter(
  patient: Doc<"patients">,
  dentistId: Id<"dentists"> | undefined,
): boolean {
  if (!dentistId) return true;

  return patient.primaryDentistId === dentistId;
}

function applyFamilyFilter(
  patient: Doc<"patients">,
  familyId: Id<"families"> | undefined,
): boolean {
  if (!familyId) return true;

  return patient.familyId === familyId;
}

function applyExcludeFamilyFilter(
  patient: Doc<"patients">,
  familyId: Id<"families"> | undefined,
): boolean {
  if (!familyId) return true;

  return patient.familyId !== familyId;
}

function sortKeyFor(sortBy: PatientSortBy, dto: PatientDto): number | string {
  switch (sortBy) {
    case "fullName":
      return dto.fullName.toLowerCase();
    case "familyName":
      return dto.family?.name?.toLowerCase() ?? "";
    case "gender":
      return dto.gender ?? "";
    case "phone":
      return dto.phone ?? "";
    case "totalInvoiced":
      return dto.totalInvoiced;
    case "totalPaid":
      return dto.totalPaid;
    case "totalUnpaid":
      return dto.totalUnpaid;
    case "availableBalance":
      return dto.availableBalance;
    case "isActive":
      return Number(dto.isActive);
    case "lastVisitAt":
      return dto.lastVisitAt ? new Date(dto.lastVisitAt).getTime() : 0;
    case "createdAt":
    default:
      return new Date(dto.createdAt).getTime();
  }
}

function compareDtos(
  a: PatientDto,
  b: PatientDto,
  sortBy: PatientSortBy,
  sortOrder: "asc" | "desc",
): number {
  const aKey = sortKeyFor(sortBy, a);
  const bKey = sortKeyFor(sortBy, b);

  let cmp = 0;
  if (typeof aKey === "number" && typeof bKey === "number") {
    cmp = aKey - bKey;
  } else {
    cmp = String(aKey).localeCompare(String(bKey));
  }

  return sortOrder === "asc" ? cmp : -cmp;
}

function matchesFilterRule(dto: PatientDto, rule: BackendFilterRule): boolean {
  switch (rule.field) {
    case "fullName":
      return matchesStringRule(dto.fullName, rule.operator, rule.value);
    case "phone":
      return matchesStringRule(dto.phone, rule.operator, rule.value);
    case "email":
      return matchesStringRule(dto.email, rule.operator, rule.value);
    case "gender":
      return matchesStringRule(dto.gender, rule.operator, rule.value);
    case "isActive":
      return matchesBooleanRule(dto.isActive, rule.operator, rule.value);
    case "totalPaid":
      return matchesNumberRule(dto.totalPaid, rule.operator, rule.value);
    case "totalUnpaid":
      return matchesNumberRule(dto.totalUnpaid, rule.operator, rule.value);
    case "totalInvoiced":
      return matchesNumberRule(dto.totalInvoiced, rule.operator, rule.value);
    default:
      return true;
  }
}

function rawPatientSortKeyFor(
  sortBy: Exclude<PatientSortBy, "familyName">,
  patient: Doc<"patients">,
): string | number {
  switch (sortBy) {
    case "fullName":
      return patient.fullName;
    case "gender":
      return patient.gender ?? "";
    case "phone":
      return patient.phone ?? "";
    case "totalInvoiced":
      return patient.totalInvoiced;
    case "totalPaid":
      return patient.totalPaid;
    case "totalUnpaid":
      return patient.totalUnpaid;
    case "availableBalance":
      return Math.max(patient.balance, 0);
    case "isActive":
      return Number(patient.deletedAt === undefined);
    case "lastVisitAt":
      return patient.lastVisitAt ?? 0;
    case "createdAt":
    default:
      return patient.createdAt;
  }
}

function compareRawPatients(
  a: Doc<"patients">,
  b: Doc<"patients">,
  sortBy: Exclude<PatientSortBy, "familyName">,
  sortOrder: "asc" | "desc",
): number {
  const aKey = rawPatientSortKeyFor(sortBy, a);
  const bKey = rawPatientSortKeyFor(sortBy, b);

  let cmp = 0;
  if (typeof aKey === "number" && typeof bKey === "number") {
    cmp = aKey - bKey;
  } else {
    cmp = String(aKey).localeCompare(String(bKey));
  }

  return sortOrder === "asc" ? cmp : -cmp;
}

function canUseIndexedPatientPage(args: {
  search?: string;
  filter?: string;
  includeInactive?: boolean;
  isActive?: boolean;
  activityFilter?: unknown;
  gender?: PatientGender;
  familyId?: Id<"families">;
  excludeFamilyId?: Id<"families">;
  primaryDentistId?: Id<"dentists">;
  sortBy?: PatientSortBy;
}): boolean {
  const sortBy = args.sortBy ?? "createdAt";
  const canUseActivePage =
    args.includeInactive !== true && args.isActive !== false;
  const canUseAllPage =
    args.includeInactive === true && args.isActive === undefined;

  return (
    normalizeSearchTerm(args.search) === null &&
    !args.filter &&
    (canUseActivePage || canUseAllPage) &&
    args.activityFilter === undefined &&
    args.gender === undefined &&
    args.familyId === undefined &&
    args.excludeFamilyId === undefined &&
    args.primaryDentistId === undefined &&
    (sortBy === "createdAt" || sortBy === "fullName")
  );
}

async function loadPatientCandidates(
  ctx: PatientReadCtx & { clinicId: Id<"clinics"> },
  args: {
    includeInactive?: boolean;
    isActive?: boolean;
    familyId?: Id<"families">;
    excludeFamilyId?: Id<"families">;
    primaryDentistId?: Id<"dentists">;
  },
): Promise<Doc<"patients">[]> {
  if (args.familyId !== undefined && args.excludeFamilyId === undefined) {
    const familyPatients = await ctx.db
      .query("patients")
      .withIndex("by_family", (q) => q.eq("familyId", args.familyId))
      .collect();

    return familyPatients.filter(
      (patient) => patient.clinicId === ctx.clinicId,
    );
  }

  if (
    args.primaryDentistId !== undefined &&
    args.familyId === undefined &&
    args.excludeFamilyId === undefined
  ) {
    return await ctx.db
      .query("patients")
      .withIndex("by_clinic_primary_dentist", (q) =>
        q
          .eq("clinicId", ctx.clinicId)
          .eq("primaryDentistId", args.primaryDentistId),
      )
      .collect();
  }

  if (args.includeInactive !== true && args.isActive !== false) {
    return await ctx.db
      .query("patients")
      .withIndex("by_clinic_deleted_created_at", (q) =>
        q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
      )
      .collect();
  }

  return await ctx.db
    .query("patients")
    .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();
}

function matchesRawPatientFilterRule(
  patient: Doc<"patients">,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "fullName":
      return matchesStringRule(patient.fullName, rule.operator, rule.value);
    case "phone":
      return matchesStringRule(patient.phone, rule.operator, rule.value);
    case "email":
      return matchesStringRule(patient.email, rule.operator, rule.value);
    case "gender":
      return matchesStringRule(patient.gender, rule.operator, rule.value);
    case "isActive":
      return matchesBooleanRule(
        patient.deletedAt === undefined,
        rule.operator,
        rule.value,
      );
    case "totalPaid":
      return matchesNumberRule(patient.totalPaid, rule.operator, rule.value);
    case "totalUnpaid":
      return matchesNumberRule(patient.totalUnpaid, rule.operator, rule.value);
    case "totalInvoiced":
      return matchesNumberRule(
        patient.totalInvoiced,
        rule.operator,
        rule.value,
      );
    default:
      return true;
  }
}

async function assertCustomIdAvailable(
  ctx: PatientReadCtx,
  clinicId: Id<"clinics">,
  customId: string,
  excludePatientId?: Id<"patients">,
): Promise<void> {
  const matches = await ctx.db
    .query("patients")
    .withIndex("by_clinic_custom_id", (q) =>
      q.eq("clinicId", clinicId).eq("customId", customId),
    )
    .collect();

  const clash = matches.find(
    (patient) =>
      patient.deletedAt === undefined && patient._id !== excludePatientId,
  );

  if (clash) {
    throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
  }
}

async function generateUniqueLinkCode(
  ctx: PatientReadCtx,
  excludePatientId?: Id<"patients">,
): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const code = generatePatientLinkCode();
    const existing = await ctx.db
      .query("patients")
      .withIndex("by_link_code", (q) => q.eq("linkCode", code))
      .first();

    if (!existing || existing._id === excludePatientId) {
      return code;
    }
  }

  throw new AppError(ERROR_CODES.INTERNAL);
}

async function generateUniqueLinkToken(
  ctx: PatientReadCtx,
  excludePatientId?: Id<"patients">,
): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const token = generatePatientLinkToken();
    const existing = await ctx.db
      .query("patients")
      .withIndex("by_link_token", (q) => q.eq("linkToken", token))
      .first();

    if (!existing || existing._id === excludePatientId) {
      return token;
    }
  }

  throw new AppError(ERROR_CODES.INTERNAL);
}

export const list = clinicQuery({
  args: {
    currentTimestamp: v.optional(v.number()),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    includeInactive: v.optional(v.boolean()),
    isActive: v.optional(v.boolean()),
    activityFilter: v.optional(patientActivityFilterValidator),
    referenceTimestamp: v.optional(v.number()),
    gender: v.optional(patientGenderValidator),
    familyId: v.optional(v.id("families")),
    excludeFamilyId: v.optional(v.id("families")),
    primaryDentistId: v.optional(v.id("dentists")),
    sortBy: v.optional(
      v.union(
        v.literal("createdAt"),
        v.literal("fullName"),
        v.literal("familyName"),
        v.literal("gender"),
        v.literal("phone"),
        v.literal("totalInvoiced"),
        v.literal("totalPaid"),
        v.literal("totalUnpaid"),
        v.literal("availableBalance"),
        v.literal("isActive"),
        v.literal("lastVisitAt"),
      ),
    ),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);

    const page = clampPage(args.page);
    const limit = clampLimit(args.limit, 10, 200);
    const sortBy: PatientSortBy = args.sortBy ?? "createdAt";
    const sortOrder = args.sortOrder ?? "desc";
    const filterNode = parseFilterNode(args.filter);
    const referenceTimestamp =
      args.referenceTimestamp ?? args.currentTimestamp ?? now();

    if (canReadAllPatients(ctx) && canUseIndexedPatientPage(args)) {
      const includeInactive =
        args.includeInactive === true && args.isActive === undefined;
      const query =
        sortBy === "fullName"
          ? includeInactive
            ? ctx.db
                .query("patients")
                .withIndex("by_clinic_full_name", (q) =>
                  q.eq("clinicId", ctx.clinicId),
                )
            : ctx.db
                .query("patients")
                .withIndex("by_clinic_deleted_full_name", (q) =>
                  q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
                )
          : includeInactive
            ? ctx.db
                .query("patients")
                .withIndex("by_clinic_created_at", (q) =>
                  q.eq("clinicId", ctx.clinicId),
                )
            : ctx.db
                .query("patients")
                .withIndex("by_clinic_deleted_created_at", (q) =>
                  q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
                );
      const rows = await query
        .order(sortOrder)
        .take(pageWindowReadLimit(page, limit));
      const offset = pageWindowOffset(page, limit);
      const paginated = rows.slice(offset, offset + limit);
      const data = await Promise.all(
        paginated.map((patient) =>
          toPatientDto(ctx, patient, referenceTimestamp),
        ),
      );

      return {
        data,
        meta: buildWindowedMeta(rows.length, page, limit),
      };
    }

    const all = await loadPatientCandidates(ctx, args);

    const accessibleAll = await filterAccessiblePatients(ctx, all);

    const filtered = accessibleAll.filter(
      (patient) =>
        applyActiveFilter(patient, args.isActive, args.includeInactive) &&
        matchesPatientActivity(
          patient,
          args.activityFilter,
          referenceTimestamp,
        ) &&
        applyGenderFilter(patient, args.gender) &&
        applyFamilyFilter(patient, args.familyId) &&
        applyExcludeFamilyFilter(patient, args.excludeFamilyId) &&
        applyDentistFilter(patient, args.primaryDentistId) &&
        matchesTextSearch(patient, args.search),
    );

    if (sortBy !== "familyName") {
      const filterMatched = filtered.filter((patient) =>
        matchesFilterNode(patient, filterNode, matchesRawPatientFilterRule),
      );
      filterMatched.sort((a, b) => compareRawPatients(a, b, sortBy, sortOrder));

      const start = (page - 1) * limit;
      const paginated = filterMatched.slice(start, start + limit);
      const data = await Promise.all(
        paginated.map((patient) =>
          toPatientDto(ctx, patient, referenceTimestamp),
        ),
      );

      return {
        data,
        meta: buildMeta(filterMatched.length, page, limit),
      };
    }

    const dtos = await Promise.all(
      filtered.map((patient) => toPatientDto(ctx, patient, referenceTimestamp)),
    );

    const filterMatched = dtos.filter((dto) =>
      matchesFilterNode(dto, filterNode, matchesFilterRule),
    );

    filterMatched.sort((a, b) => compareDtos(a, b, sortBy, sortOrder));

    const start = (page - 1) * limit;
    const paginated = filterMatched.slice(start, start + limit);

    return {
      data: paginated,
      meta: buildMeta(filterMatched.length, page, limit),
    };
  },
});

export const getSummary = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);

    const page = clampPage(args.page);
    const limit = clampLimit(args.limit, 20);

    const searchTerm = normalizeSearchTerm(args.search);
    let matches: Doc<"patients">[];
    const canUseWindowedSummary = canReadAllPatients(ctx);
    const readLimit = pageWindowReadLimit(page, limit);

    if (searchTerm !== null) {
      const query = ctx.db
        .query("patients")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", searchTerm)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined),
        );
      matches = canUseWindowedSummary
        ? await query.take(readLimit)
        : await query.collect();
    } else {
      const query = ctx.db
        .query("patients")
        .withIndex("by_clinic_deleted_full_name", (q) =>
          q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
        );
      matches = canUseWindowedSummary
        ? await query.take(readLimit)
        : await query.collect();
    }

    const accessibleMatches = await filterAccessiblePatients(ctx, matches);
    const active = accessibleMatches;
    active.sort((a, b) => a.fullName.localeCompare(b.fullName));

    const start = (page - 1) * limit;
    const paginated = active.slice(start, start + limit);

    return {
      data: paginated.map((patient) => ({
        id: patient._id,
        customId: patient.customId ?? null,
        fullName: patient.fullName,
        photoUrl: patient.photoUrl ?? null,
      })),
      meta: canUseWindowedSummary
        ? buildWindowedMeta(matches.length, page, limit)
        : buildMeta(active.length, page, limit),
    };
  },
});

export const get = clinicQuery({
  args: {
    currentTimestamp: v.optional(v.number()),
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    const patient = await requireAccessiblePatient(ctx, args.patientId);
    return await toPatientDto(ctx, patient, args.currentTimestamp ?? now());
  },
});

export const getDentists = clinicQuery({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    const patient = await requireAccessiblePatient(ctx, args.patientId);

    const [plans, visits] = await Promise.all([
      ctx.db
        .query("treatmentPlans")
        .withIndex("by_patient", (q) => q.eq("patientId", patient._id))
        .collect(),
      ctx.db
        .query("visits")
        .withIndex("by_patient", (q) => q.eq("patientId", patient._id))
        .collect(),
    ]);

    const dentistIds = new Set<Id<"dentists">>();
    if (patient.primaryDentistId) {
      dentistIds.add(patient.primaryDentistId);
    }
    for (const plan of plans) {
      if (plan.deletedAt === undefined) dentistIds.add(plan.dentistId);
    }
    for (const visit of visits) {
      if (visit.deletedAt === undefined) dentistIds.add(visit.dentistId);
    }

    const dentists = await Promise.all(
      Array.from(dentistIds).map(async (id) => {
        const dentist = await ctx.db.get(id);
        if (!dentist) return null;
        const member = await ctx.db.get(dentist.memberId);
        const user = member ? await ctx.db.get(member.userId) : null;

        return {
          id: dentist._id,
          userId: member?.userId ?? "",
          specialization: dentist.specialization ?? null,
          color: dentist.color,
          isArchived:
            dentist.deletedAt !== undefined || member?.deletedAt !== undefined,
          user: user
            ? {
                id: user._id,
                name:
                  user.name ??
                  [user.firstName, user.lastName]
                    .filter((part) => !!part)
                    .join(" ")
                    .trim() ??
                  "",
                image: user.image ?? null,
              }
            : null,
        };
      }),
    );

    return dentists.filter(isDefined);
  },
});

export const create = clinicMutation({
  args: {
    fullName: v.string(),
    customId: v.optional(v.string()),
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
    notes: v.optional(v.string()),
    familyId: v.optional(v.id("families")),
    primaryDentistId: v.optional(v.id("dentists")),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_CREATE);

    const fullName = args.fullName.trim();
    if (fullName.length === 0) {
      throw new AppError(ERROR_CODES.FIRST_NAME_REQUIRED);
    }

    const customId = args.customId?.trim();
    if (customId && customId.length > 0) {
      await assertCustomIdAvailable(ctx, ctx.clinicId, customId);
    }

    if (args.familyId) {
      await requireFamily(ctx, ctx.clinicId, args.familyId);
    }

    if (args.primaryDentistId) {
      await requireDentistForClinic(ctx, ctx.clinicId, args.primaryDentistId);
    }

    const timestamp = now();
    const linkCode = await generateUniqueLinkCode(ctx);
    const linkToken = await generateUniqueLinkToken(ctx);

    let photoUrl: string | undefined;
    if (args.photoUrl !== undefined) {
      const trimmed = args.photoUrl.trim();
      if (trimmed.length > 0) {
        assertConfiguredPublicAssetUrl(trimmed);
        photoUrl = trimmed;
      }
    }

    const patientId = await ctx.db.insert("patients", {
      clinicId: ctx.clinicId,
      familyId: args.familyId,
      customId: customId && customId.length > 0 ? customId : undefined,
      fullName,
      phone: args.phone?.trim() || undefined,
      email: args.email?.trim() || undefined,
      searchText: buildPatientSearchText({
        fullName,
        phone: args.phone?.trim() || undefined,
        email: args.email?.trim() || undefined,
        customId: customId && customId.length > 0 ? customId : undefined,
      }),
      dateOfBirth: args.dateOfBirth ?? undefined,
      gender: args.gender,
      isChild: args.isChild ?? false,
      address: args.address?.trim() || undefined,
      city: args.city?.trim() || undefined,
      state: args.state?.trim() || undefined,
      postalCode: args.postalCode?.trim() || undefined,
      country: args.country?.trim() || undefined,
      photoUrl,
      notes: args.notes ?? undefined,
      primaryDentistId: args.primaryDentistId,
      createdByUserId: ctx.userId,
      linkCode,
      linkToken,
      balance: 0,
      totalInvoiced: 0,
      totalPaid: 0,
      totalUnpaid: 0,
      visitCount: 0,
      lastVisitAt: undefined,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    const patient = await ctx.db.get(patientId);
    if (!patient) {
      throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
    }
    await syncPatientAccess(ctx, ctx.clinicId, patient._id);

    return await toPatientDto(ctx, patient, timestamp);
  },
});

export const update = clinicMutation({
  args: {
    patientId: v.id("patients"),
    fullName: v.optional(v.string()),
    customId: v.optional(v.union(v.string(), v.null())),
    phone: v.optional(v.union(v.string(), v.null())),
    email: v.optional(v.union(v.string(), v.null())),
    dateOfBirth: v.optional(v.union(v.string(), v.null())),
    gender: v.optional(v.union(patientGenderValidator, v.null())),
    isChild: v.optional(v.boolean()),
    address: v.optional(v.union(v.string(), v.null())),
    city: v.optional(v.union(v.string(), v.null())),
    state: v.optional(v.union(v.string(), v.null())),
    postalCode: v.optional(v.union(v.string(), v.null())),
    country: v.optional(v.union(v.string(), v.null())),
    photoUrl: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.union(v.string(), v.null())),
    familyId: v.optional(v.union(v.id("families"), v.null())),
    primaryDentistId: v.optional(v.union(v.id("dentists"), v.null())),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    const patient = await requireAccessiblePatient(ctx, args.patientId);

    const timestamp = now();
    const patch: Partial<Doc<"patients">> = { updatedAt: timestamp };

    if (args.fullName !== undefined) {
      const nextName = args.fullName.trim();
      if (nextName.length === 0) {
        throw new AppError(ERROR_CODES.FIRST_NAME_REQUIRED);
      }
      patch.fullName = nextName;
    }

    if (args.customId !== undefined) {
      if (args.customId === null || args.customId.trim().length === 0) {
        patch.customId = undefined;
      } else {
        const next = args.customId.trim();
        if (next !== patient.customId) {
          await assertCustomIdAvailable(ctx, ctx.clinicId, next, patient._id);
        }
        patch.customId = next;
      }
    }

    if (args.phone !== undefined) {
      patch.phone =
        args.phone === null || args.phone.trim().length === 0
          ? undefined
          : args.phone.trim();
    }
    if (args.email !== undefined) {
      patch.email =
        args.email === null || args.email.trim().length === 0
          ? undefined
          : args.email.trim();
    }
    if (args.dateOfBirth !== undefined) {
      patch.dateOfBirth =
        args.dateOfBirth === null ? undefined : args.dateOfBirth;
    }
    if (args.gender !== undefined) {
      patch.gender = args.gender === null ? undefined : args.gender;
    }
    if (args.isChild !== undefined) {
      patch.isChild = args.isChild;
    }
    if (args.address !== undefined) {
      patch.address = args.address === null ? undefined : args.address;
    }
    if (args.city !== undefined) {
      patch.city = args.city === null ? undefined : args.city;
    }
    if (args.state !== undefined) {
      patch.state = args.state === null ? undefined : args.state;
    }
    if (args.postalCode !== undefined) {
      patch.postalCode = args.postalCode === null ? undefined : args.postalCode;
    }
    if (args.country !== undefined) {
      patch.country = args.country === null ? undefined : args.country;
    }
    if (args.photoUrl !== undefined) {
      if (args.photoUrl === null) {
        patch.photoUrl = undefined;
      } else {
        const trimmed = args.photoUrl.trim();
        if (trimmed.length === 0) {
          patch.photoUrl = undefined;
        } else {
          assertConfiguredPublicAssetUrl(trimmed);
          patch.photoUrl = trimmed;
        }
      }
    }
    if (args.notes !== undefined) {
      patch.notes = args.notes === null ? undefined : args.notes;
    }

    if (args.familyId !== undefined) {
      if (args.familyId === null) {
        patch.familyId = undefined;
      } else {
        await requireFamily(ctx, ctx.clinicId, args.familyId);
        patch.familyId = args.familyId;
      }
    }

    if (args.primaryDentistId !== undefined) {
      if (args.primaryDentistId === null) {
        patch.primaryDentistId = undefined;
      } else {
        await requireDentistForClinic(ctx, ctx.clinicId, args.primaryDentistId);
        patch.primaryDentistId = args.primaryDentistId;
      }
    }

    if (
      args.fullName !== undefined ||
      args.customId !== undefined ||
      args.phone !== undefined ||
      args.email !== undefined
    ) {
      patch.searchText = buildPatientSearchText({ ...patient, ...patch });
    }

    if (args.isActive !== undefined) {
      if (args.isActive === true && patient.deletedAt !== undefined) {
        patch.deletedAt = undefined;
      }
      if (args.isActive === false && patient.deletedAt === undefined) {
        await cascadeDeletePatient(ctx, ctx.clinicId, patient._id, ctx.userId);
        const refreshed = await ctx.db.get(patient._id);
        if (!refreshed) {
          throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
        }

        return await toPatientDto(ctx, refreshed, timestamp);
      }
    }

    if (args.familyId !== undefined && args.familyId !== patient.familyId) {
      if (patient.familyId) {
        const priorFamily = await ctx.db.get(patient.familyId);
        if (priorFamily?.headPatientId === patient._id) {
          const nextHeadPatientId =
            await selectNextFamilyHeadIdAfterPatientLeaves(
              ctx,
              priorFamily._id,
              patient._id,
            );
          await ctx.db.patch(priorFamily._id, {
            headPatientId: nextHeadPatientId,
            updatedAt: now(),
          });
        }
      }
    }

    await ctx.db.patch(patient._id, patch);
    if (
      args.fullName !== undefined ||
      args.address !== undefined ||
      args.familyId !== undefined
    ) {
      await refreshInvoiceSearchTextForPatient(ctx, patient._id);
    }
    if (args.primaryDentistId !== undefined || args.isActive !== undefined) {
      await syncPatientAccess(
        ctx,
        ctx.clinicId,
        patient._id,
        patient.primaryDentistId ? [patient.primaryDentistId] : [],
      );
    }

    const refreshed = await ctx.db.get(patient._id);
    if (!refreshed) {
      throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
    }

    return await toPatientDto(ctx, refreshed, timestamp);
  },
});

export const remove = clinicMutation({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_DELETE);
    const patient = await requireAccessiblePatient(ctx, args.patientId);

    if (patient.familyId) {
      const family = await ctx.db.get(patient.familyId);
      if (family?.headPatientId === patient._id) {
        const nextHeadPatientId =
          await selectNextFamilyHeadIdAfterPatientLeaves(
            ctx,
            family._id,
            patient._id,
          );
        await ctx.db.patch(family._id, {
          headPatientId: nextHeadPatientId,
          updatedAt: now(),
        });
      }
    }

    await cascadeDeletePatient(ctx, ctx.clinicId, patient._id, ctx.userId);

    return { patientId: patient._id };
  },
});

export const restore = clinicMutation({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    const patient = await ctx.db.get(args.patientId);
    if (
      !patient ||
      patient.clinicId !== ctx.clinicId ||
      !(await canAccessPatient(ctx, patient))
    ) {
      throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
    }

    if (patient.deletedAt === undefined) {
      return await toPatientDto(ctx, patient, now());
    }

    await ctx.db.patch(patient._id, {
      deletedAt: undefined,
      updatedAt: now(),
    });
    await syncPatientAccess(ctx, ctx.clinicId, patient._id);

    const refreshed = await ctx.db.get(patient._id);
    if (!refreshed) {
      throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
    }

    return await toPatientDto(ctx, refreshed, now());
  },
});

export const refundBalance = clinicMutation({
  args: {
    patientId: v.id("patients"),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    requirePatientBalanceRefundPermission(ctx);
    const patient = await requireAccessiblePatient(ctx, args.patientId);

    if (!Number.isFinite(args.amount) || args.amount <= 0) {
      throw new AppError(ERROR_CODES.INVALID_PAYMENT_AMOUNT);
    }

    const currentBalance = await getPatientLedgerBalance(ctx, patient._id);
    const availableBalance = Math.max(currentBalance, 0);
    if (args.amount > availableBalance) {
      throw new AppError(ERROR_CODES.BALANCE_WOULD_GO_NEGATIVE);
    }

    await appendLedgerEntry(
      ctx,
      ctx.clinicId,
      patient._id,
      -args.amount,
      "manual_adjustment",
      "patient_balance_refund",
      patient._id,
      ctx.userId,
    );

    const refreshed = await ctx.db.get(patient._id);
    if (!refreshed) {
      throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
    }

    return await toPatientDto(ctx, refreshed, now());
  },
});

export const regenerateLink = clinicMutation({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    const patient = await requireAccessiblePatient(ctx, args.patientId);

    const [linkCode, linkToken] = await Promise.all([
      generateUniqueLinkCode(ctx, patient._id),
      generateUniqueLinkToken(ctx, patient._id),
    ]);

    await ctx.db.patch(patient._id, {
      linkCode,
      linkToken,
      updatedAt: now(),
    });

    return { linkCode, linkToken };
  },
});
