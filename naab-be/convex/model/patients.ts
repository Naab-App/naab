import { selectNextFamilyHeadPatientId } from "@naab/shared/family-head";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { ClinicMutationCtx, ClinicQueryCtx } from "../functions";
import { AppError, ERROR_CODES } from "../lib/errors";
import { assertConfiguredPublicAssetUrl } from "../lib/s3";
import type { PatientGender } from "../lib/clinical";
import {
  type BackendFilterRule,
  buildMeta,
  clampLimit,
  clampPage,
  isDefined,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
} from "../lib/listing";
import { PERMISSIONS } from "../lib/rbac/constants";
import {
  buildWindowedMeta,
  pageWindowOffset,
  pageWindowReadLimit,
} from "../lib/pagination";
import { requireDentistForClinic } from "./authz/dentist";
import {
  canReadAllPatients,
  filterAccessiblePatients,
  requireAccessiblePatient,
} from "./authz/patients";
import { syncPatientAccess } from "./authz/patientAccess";
import { hasPermissionValue } from "@naab/shared/rbac";
import {
  appendLedgerEntry,
  getPatientLedgerBalance,
} from "./billing/ledger";
import { refreshInvoiceSearchTextForPatient } from "./billing/invoiceSearch";
import { now } from "../lib/time";
import { requireFamily } from "./clinical/records";
import { normalizeOptionalPhone } from "./phone";
import { buildPatientSearchText } from "./patientSearch";
import { toIsoTimestamp } from "./readModels";
import { normalizeSearchTerm, searchTextIncludes } from "./searchText";
import {
  matchesPatientActivity,
  type PatientActivityFilter,
} from "@naab/shared/patient-activity";

type PatientReadCtx = Pick<QueryCtx | MutationCtx, "db">;
type PatientWriteCtx = ClinicMutationCtx;

export type PatientSortBy =
  | "createdAt"
  | "fullName"
  | "familyName"
  | "gender"
  | "phone"
  | "totalInvoiced"
  | "totalPaid"
  | "totalUnpaid"
  | "availableBalance"
  | "lastVisitAt";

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

export interface PatientDto {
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

type PatientFilterSource = Pick<
  Doc<"patients">,
  "fullName" | "totalPaid" | "totalUnpaid" | "totalInvoiced"
> &
  Partial<Pick<Doc<"patients">, "phone" | "email" | "gender">>;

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

export async function toPatientDto(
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
    balance: patient.balance,
    totalInvoiced: patient.totalInvoiced,
    totalPaid: patient.totalPaid,
    totalUnpaid: patient.totalUnpaid,
    availableBalance: Math.max(patient.balance, 0),
    visitCount: patient.visitCount,
    lastVisitAt: toIsoTimestamp(patient.lastVisitAt),
    allergies,
    hasDangerAllergy,
    createdAt: toIsoTimestamp(patient.createdAt)!,
    updatedAt: toIsoTimestamp(patient.updatedAt)!,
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

function matchesPatientFilterRule(
  source: PatientFilterSource,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "fullName":
      return matchesStringRule(source.fullName, rule.operator, rule.value);
    case "phone":
      return matchesStringRule(source.phone, rule.operator, rule.value);
    case "email":
      return matchesStringRule(source.email, rule.operator, rule.value);
    case "gender":
      return matchesStringRule(source.gender, rule.operator, rule.value);
    case "totalPaid":
      return matchesNumberRule(source.totalPaid, rule.operator, rule.value);
    case "totalUnpaid":
      return matchesNumberRule(source.totalUnpaid, rule.operator, rule.value);
    case "totalInvoiced":
      return matchesNumberRule(source.totalInvoiced, rule.operator, rule.value);
    default:
      return true;
  }
}

function dtoSortKeyFor(sortBy: PatientSortBy, dto: PatientDto): number | string {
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
    case "lastVisitAt":
      return dto.lastVisitAt ? new Date(dto.lastVisitAt).getTime() : 0;
    case "createdAt":
    default:
      return new Date(dto.createdAt).getTime();
  }
}

function rawSortKeyFor(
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
    case "lastVisitAt":
      return patient.lastVisitAt ?? 0;
    case "createdAt":
    default:
      return patient.createdAt;
  }
}

function compareSortKeys(
  aKey: number | string,
  bKey: number | string,
  sortOrder: "asc" | "desc",
): number {
  let cmp = 0;
  if (typeof aKey === "number" && typeof bKey === "number") {
    cmp = aKey - bKey;
  } else {
    cmp = String(aKey).localeCompare(String(bKey));
  }

  return sortOrder === "asc" ? cmp : -cmp;
}

function comparePatientDtos(
  a: PatientDto,
  b: PatientDto,
  sortBy: PatientSortBy,
  sortOrder: "asc" | "desc",
): number {
  return compareSortKeys(
    dtoSortKeyFor(sortBy, a),
    dtoSortKeyFor(sortBy, b),
    sortOrder,
  );
}

function compareRawPatients(
  a: Doc<"patients">,
  b: Doc<"patients">,
  sortBy: Exclude<PatientSortBy, "familyName">,
  sortOrder: "asc" | "desc",
): number {
  return compareSortKeys(
    rawSortKeyFor(sortBy, a),
    rawSortKeyFor(sortBy, b),
    sortOrder,
  );
}

function canUseIndexedPatientPage(args: {
  search?: string;
  filter?: string;
  activityFilter?: unknown;
  gender?: PatientGender;
  familyId?: Id<"families">;
  excludeFamilyId?: Id<"families">;
  primaryDentistId?: Id<"dentists">;
  sortBy?: PatientSortBy;
}): boolean {
  const sortBy = args.sortBy ?? "createdAt";

  return (
    normalizeSearchTerm(args.search) === null &&
    !args.filter &&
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
      (patient) =>
        patient.clinicId === ctx.clinicId && patient.deletedAt === undefined,
    );
  }

  if (
    args.primaryDentistId !== undefined &&
    args.familyId === undefined &&
    args.excludeFamilyId === undefined
  ) {
    const dentistPatients = await ctx.db
      .query("patients")
      .withIndex("by_clinic_primary_dentist", (q) =>
        q
          .eq("clinicId", ctx.clinicId)
          .eq("primaryDentistId", args.primaryDentistId),
      )
      .collect();

    return dentistPatients.filter((patient) => patient.deletedAt === undefined);
  }

  return await ctx.db
    .query("patients")
    .withIndex("by_clinic_deleted_created_at", (q) =>
      q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
    )
    .collect();
}

function matchesPatientListFilters(
  patient: Doc<"patients">,
  args: {
    activityFilter?: PatientActivityFilter;
    referenceTimestamp: number;
    gender?: PatientGender;
    familyId?: Id<"families">;
    excludeFamilyId?: Id<"families">;
    primaryDentistId?: Id<"dentists">;
    search?: string;
  },
): boolean {
  return (
    matchesPatientActivity({
      visitCount: patient.visitCount,
      lastVisitAt: patient.lastVisitAt,
      activityFilter: args.activityFilter,
      referenceTimestamp: args.referenceTimestamp,
    }) &&
    (args.gender === undefined || patient.gender === args.gender) &&
    (args.familyId === undefined || patient.familyId === args.familyId) &&
    (args.excludeFamilyId === undefined ||
      patient.familyId !== args.excludeFamilyId) &&
    (args.primaryDentistId === undefined ||
      patient.primaryDentistId === args.primaryDentistId) &&
    matchesTextSearch(patient, args.search)
  );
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

function requirePatientBalanceRefundPermission(ctx: {
  permissions: ReadonlySet<string>;
  dentistId: Id<"dentists"> | null;
}) {
  const canRefundOtherInvoices =
    hasPermissionValue(ctx.permissions, PERMISSIONS.OTHER_INVOICES_UPDATE) ||
    hasPermissionValue(ctx.permissions, PERMISSIONS.OTHER_INVOICES_DELETE);
  const canRefundOwnInvoices =
    ctx.dentistId !== null &&
    (hasPermissionValue(ctx.permissions, PERMISSIONS.MY_INVOICES_UPDATE) ||
      hasPermissionValue(ctx.permissions, PERMISSIONS.MY_INVOICES_DELETE));

  if (!canRefundOtherInvoices && !canRefundOwnInvoices) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

export async function queryPatientListPage(
  ctx: ClinicQueryCtx,
  args: {
    currentTimestamp?: number;
    page?: number;
    limit?: number;
    search?: string;
    filter?: string;
    activityFilter?: PatientActivityFilter;
    referenceTimestamp?: number;
    gender?: PatientGender;
    familyId?: Id<"families">;
    excludeFamilyId?: Id<"families">;
    primaryDentistId?: Id<"dentists">;
    sortBy?: PatientSortBy;
    sortOrder?: "asc" | "desc";
  },
) {
  const page = clampPage(args.page);
  const limit = clampLimit(args.limit, 10, 200);
  const sortBy: PatientSortBy = args.sortBy ?? "createdAt";
  const sortOrder = args.sortOrder ?? "desc";
  const filterNode = parseFilterNode(args.filter);
  const referenceTimestamp =
    args.referenceTimestamp ?? args.currentTimestamp ?? now();

  if (canReadAllPatients(ctx) && canUseIndexedPatientPage(args)) {
    const query =
      sortBy === "fullName"
        ? ctx.db
            .query("patients")
            .withIndex("by_clinic_deleted_full_name", (q) =>
              q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
            )
        : ctx.db
            .query("patients")
            .withIndex("by_clinic_deleted_created_at", (q) =>
              q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
            );
    const rows = await query.order(sortOrder).take(pageWindowReadLimit(page, limit));
    const offset = pageWindowOffset(page, limit);
    const paginated = rows.slice(offset, offset + limit);
    const data = await Promise.all(
      paginated.map((patient) => toPatientDto(ctx, patient, referenceTimestamp)),
    );

    return {
      data,
      meta: buildWindowedMeta(rows.length, page, limit),
    };
  }

  const all = await loadPatientCandidates(ctx, args);
  const accessibleAll = await filterAccessiblePatients(ctx, all);
  const filtered = accessibleAll.filter((patient) =>
    matchesPatientListFilters(patient, { ...args, referenceTimestamp }),
  );

  if (sortBy !== "familyName") {
    const filterMatched = filtered.filter((patient) =>
      matchesFilterNode(patient, filterNode, matchesPatientFilterRule),
    );
    filterMatched.sort((a, b) => compareRawPatients(a, b, sortBy, sortOrder));

    const start = (page - 1) * limit;
    const paginated = filterMatched.slice(start, start + limit);
    const data = await Promise.all(
      paginated.map((patient) => toPatientDto(ctx, patient, referenceTimestamp)),
    );

    return {
      data,
      meta: buildMeta(filterMatched.length, page, limit),
    };
  }

  const rows = await Promise.all(
    filtered.map(async (patient) => ({
      patient,
      dto: await toPatientDto(ctx, patient, referenceTimestamp),
    })),
  );
  const filterMatched = rows
    .filter(({ patient }) =>
      matchesFilterNode(patient, filterNode, matchesPatientFilterRule),
    )
    .map(({ dto }) => dto);

  filterMatched.sort((a, b) => comparePatientDtos(a, b, sortBy, sortOrder));

  const start = (page - 1) * limit;
  const paginated = filterMatched.slice(start, start + limit);

  return {
    data: paginated,
    meta: buildMeta(filterMatched.length, page, limit),
  };
}

export async function queryPatientSummaryPage(
  ctx: ClinicQueryCtx,
  args: {
    page?: number;
    limit?: number;
    search?: string;
  },
) {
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
  accessibleMatches.sort((a, b) => a.fullName.localeCompare(b.fullName));

  const start = (page - 1) * limit;
  const paginated = accessibleMatches.slice(start, start + limit);

  return {
    data: paginated.map((patient) => ({
      id: patient._id,
      customId: patient.customId ?? null,
      fullName: patient.fullName,
      photoUrl: patient.photoUrl ?? null,
    })),
    meta: canUseWindowedSummary
      ? buildWindowedMeta(matches.length, page, limit)
      : buildMeta(accessibleMatches.length, page, limit),
  };
}

export async function getPatientDto(
  ctx: ClinicQueryCtx,
  patientId: Id<"patients">,
  referenceTimestamp: number,
) {
  const patient = await requireAccessiblePatient(ctx, patientId);
  return await toPatientDto(ctx, patient, referenceTimestamp);
}

export async function queryPatientDentists(
  ctx: ClinicQueryCtx,
  patientId: Id<"patients">,
) {
  const patient = await requireAccessiblePatient(ctx, patientId);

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
}

export async function createPatient(
  ctx: PatientWriteCtx,
  args: {
    fullName: string;
    customId?: string;
    phone?: string;
    email?: string;
    dateOfBirth?: string;
    gender?: PatientGender;
    isChild?: boolean;
    address?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    photoUrl?: string;
    notes?: string;
    familyId?: Id<"families">;
    primaryDentistId?: Id<"dentists">;
  },
) {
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
    phone: normalizeOptionalPhone(args.phone),
    email: args.email?.trim() || undefined,
    searchText: buildPatientSearchText({
      fullName,
      phone: normalizeOptionalPhone(args.phone),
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
}

export async function updatePatient(
  ctx: PatientWriteCtx,
  args: {
    patientId: Id<"patients">;
    fullName?: string;
    customId?: string | null;
    phone?: string | null;
    email?: string | null;
    dateOfBirth?: string | null;
    gender?: PatientGender | null;
    isChild?: boolean;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    country?: string | null;
    photoUrl?: string | null;
    notes?: string | null;
    familyId?: Id<"families"> | null;
    primaryDentistId?: Id<"dentists"> | null;
  },
) {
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
    patch.phone = normalizeOptionalPhone(args.phone);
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

  if (args.familyId !== undefined && args.familyId !== patient.familyId) {
    if (patient.familyId) {
      const priorFamily = await ctx.db.get(patient.familyId);
      if (priorFamily?.headPatientId === patient._id) {
        const nextHeadPatientId = await selectNextFamilyHeadIdAfterPatientLeaves(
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
  if (args.primaryDentistId !== undefined) {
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
}

export async function refundPatientBalance(
  ctx: PatientWriteCtx,
  args: {
    patientId: Id<"patients">;
    amount: number;
  },
) {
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
}
