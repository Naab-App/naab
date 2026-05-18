import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import type { ClinicQueryCtx, PermissionString } from "./functions";
import { clinicQuery } from "./functions";
import { clampLimit } from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import { getMemberStatus } from "./model/authz/membership";
import { filterAccessiblePatients } from "./model/authz/patients";
import { hasPermission } from "./model/authz/permissions";
import { getBranchPublicId } from "./model/branches";
import {
  normalizeSearchTerm,
  normalizeSearchText,
  searchTextIncludes,
} from "./model/searchText";

const searchBucketValidator = v.union(
  v.literal("patients"),
  v.literal("staff"),
  v.literal("branches"),
  v.literal("treatments"),
  v.literal("allergies"),
  v.literal("stockItems"),
  v.literal("medicines"),
  v.literal("exportJobs"),
);

const SEARCH_BUCKETS = [
  "patients",
  "staff",
  "branches",
  "treatments",
  "allergies",
  "stockItems",
  "medicines",
  "exportJobs",
] as const;

const MAX_PATIENT_SEARCH_CANDIDATES = 500;
const MAX_BUCKET_SEARCH_CANDIDATES = 500;

type SearchBucket = (typeof SEARCH_BUCKETS)[number];
type NamedSearchResult = { id: string; name: string };
type SearchResults = {
  patients: { id: string; fullName: string; customId: string | null }[];
  staff: {
    id: string;
    role: string;
    user: { name: string; email: string };
  }[];
  branches: NamedSearchResult[];
  treatments: NamedSearchResult[];
  allergies: NamedSearchResult[];
  stockItems: NamedSearchResult[];
  medicines: NamedSearchResult[];
  exportJobs: NamedSearchResult[];
};

function emptyResults(): SearchResults {
  return {
    patients: [],
    staff: [],
    branches: [],
    treatments: [],
    allergies: [],
    stockItems: [],
    medicines: [],
    exportJobs: [],
  };
}

function normalize(raw: string): string {
  return normalizeSearchText(raw);
}

function matches(needle: string, ...values: Array<string | null | undefined>) {
  return (
    needle.length === 0 ||
    values.some((value) => searchTextIncludes(value, needle))
  );
}

function byName<T extends { name: string }>(a: T, b: T) {
  return a.name.localeCompare(b.name);
}

function takeMapped<T, R>(rows: T[], limit: number, map: (row: T) => R): R[] {
  return rows.slice(0, limit).map(map);
}

function readLimitFor(limit: number): number {
  return Math.min(Math.max(limit * 10, limit), MAX_BUCKET_SEARCH_CANDIDATES);
}

function uniqueById<T extends { _id: string }>(rows: T[][]): T[] {
  return [...new Map(rows.flat().map((row) => [row._id, row])).values()];
}

async function getPatientRows(
  ctx: ClinicQueryCtx,
  search: string,
  limit: number,
): Promise<Doc<"patients">[]> {
  const readLimit = Math.min(
    readLimitFor(limit),
    MAX_PATIENT_SEARCH_CANDIDATES,
  );
  const searchTerm = normalizeSearchTerm(search);

  if (searchTerm === null) {
    return await ctx.db
      .query("patients")
      .withIndex("by_clinic_deleted_full_name", (q) =>
        q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
      )
      .take(readLimit);
  }

  const [nameMatches, customIdMatches, phoneMatches] = await Promise.all([
    ctx.db
      .query("patients")
      .withSearchIndex("search_text", (q) =>
        q
          .search("searchText", searchTerm)
          .eq("clinicId", ctx.clinicId)
          .eq("deletedAt", undefined),
      )
      .take(readLimit),
    ctx.db
      .query("patients")
      .withIndex("by_clinic_custom_id", (q) =>
        q.eq("clinicId", ctx.clinicId).eq("customId", search.trim()),
      )
      .take(readLimit),
    ctx.db
      .query("patients")
      .withIndex("by_clinic_phone", (q) =>
        q.eq("clinicId", ctx.clinicId).eq("phone", search.trim()),
      )
      .take(readLimit),
  ]);

  return uniqueById([nameMatches, customIdMatches, phoneMatches]);
}

async function searchPatients(
  ctx: ClinicQueryCtx,
  search: string,
  limit: number,
): Promise<SearchResults["patients"]> {
  const rows = await getPatientRows(ctx, search, limit);
  const accessibleRows = await filterAccessiblePatients(ctx, rows);
  const matchesRows = accessibleRows
    .filter((p) => p.deletedAt === undefined)
    .sort((a, b) => a.fullName.localeCompare(b.fullName));

  return takeMapped(matchesRows, limit, (p) => ({
    id: p._id,
    fullName: p.fullName,
    customId: p.customId ?? null,
  }));
}

async function searchStaff(
  ctx: ClinicQueryCtx,
  needle: string,
  limit: number,
): Promise<SearchResults["staff"]> {
  const members = needle
    ? await ctx.db
        .query("clinicMembers")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", needle)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined),
        )
        .take(readLimitFor(limit))
    : await ctx.db
        .query("clinicMembers")
        .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
        .take(readLimitFor(limit));
  const activeMembers = members.filter(
    (member) =>
      member.deletedAt === undefined && getMemberStatus(member) === "active",
  );
  const rows = await Promise.all(
    activeMembers.map(async (member) => {
      const [user, role] = await Promise.all([
        ctx.db.get(member.userId),
        ctx.db.get(member.roleId),
      ]);
      const email = user?.email ?? "";
      const name = (user?.name ?? email) || "Member";

      return {
        id: member._id,
        role: role?.name ?? "member",
        user: { name, email },
      };
    }),
  );

  return rows
    .filter(
      (row) =>
        needle.length > 0 ||
        matches(needle, row.user.name, row.user.email, row.role),
    )
    .sort((a, b) => a.user.name.localeCompare(b.user.name))
    .slice(0, limit);
}

async function searchBranches(
  ctx: ClinicQueryCtx,
  needle: string,
  limit: number,
): Promise<SearchResults["branches"]> {
  const rows = needle
    ? await ctx.db
        .query("branches")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", needle)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined),
        )
        .take(readLimitFor(limit))
    : await ctx.db
        .query("branches")
        .withIndex("by_clinic_created_at", (q) =>
          q.eq("clinicId", ctx.clinicId),
        )
        .order("desc")
        .take(readLimitFor(limit));
  const matchesRows = rows
    .filter(
      (b) =>
        b.deletedAt === undefined &&
        (needle.length > 0 ||
          matches(needle, b.name, b.code, b.phone, b.email, b.address, b.city)),
    )
    .sort((a, b) => b.createdAt - a.createdAt);

  return takeMapped(matchesRows, limit, (b) => ({
    id: getBranchPublicId(b),
    name: b.name,
  }));
}

async function searchTreatments(
  ctx: ClinicQueryCtx,
  needle: string,
  limit: number,
): Promise<SearchResults["treatments"]> {
  const rows = needle
    ? await ctx.db
        .query("treatments")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", needle)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined),
        )
        .take(readLimitFor(limit))
    : await ctx.db
        .query("treatments")
        .withIndex("by_clinic_sort_order", (q) =>
          q.eq("clinicId", ctx.clinicId),
        )
        .take(readLimitFor(limit));
  const matchesRows = rows
    .filter(
      (t) =>
        t.deletedAt === undefined &&
        (needle.length > 0 || matches(needle, t.name, t.code, t.description)),
    )
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  return takeMapped(matchesRows, limit, (t) => ({ id: t._id, name: t.name }));
}

async function searchAllergies(
  ctx: ClinicQueryCtx,
  needle: string,
  limit: number,
): Promise<SearchResults["allergies"]> {
  const rows = needle
    ? await ctx.db
        .query("allergies")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", needle)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined),
        )
        .take(readLimitFor(limit))
    : await ctx.db
        .query("allergies")
        .withIndex("by_clinic_name", (q) => q.eq("clinicId", ctx.clinicId))
        .take(readLimitFor(limit));
  const matchesRows = rows
    .filter(
      (a) =>
        a.deletedAt === undefined &&
        (needle.length > 0 || matches(needle, a.name, a.description)),
    )
    .sort(byName);

  return takeMapped(matchesRows, limit, (a) => ({ id: a._id, name: a.name }));
}

async function searchStockItems(
  ctx: ClinicQueryCtx,
  needle: string,
  limit: number,
): Promise<SearchResults["stockItems"]> {
  const rows = needle
    ? await ctx.db
        .query("stockItems")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", needle)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined)
            .eq("isActive", true),
        )
        .take(readLimitFor(limit))
    : await ctx.db
        .query("stockItems")
        .withIndex("by_clinic_name", (q) => q.eq("clinicId", ctx.clinicId))
        .take(readLimitFor(limit));
  const matchesRows = rows
    .filter(
      (s) =>
        s.deletedAt === undefined &&
        s.isActive &&
        (needle.length > 0 || matches(needle, s.name, s.description)),
    )
    .sort(byName);

  return takeMapped(matchesRows, limit, (s) => ({ id: s._id, name: s.name }));
}

async function searchMedicines(
  ctx: ClinicQueryCtx,
  needle: string,
  limit: number,
): Promise<SearchResults["medicines"]> {
  const templates = needle
    ? await ctx.db
        .query("prescriptionTemplates")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", needle)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined),
        )
        .take(readLimitFor(limit))
    : await ctx.db
        .query("prescriptionTemplates")
        .withIndex("by_clinic_name", (q) => q.eq("clinicId", ctx.clinicId))
        .take(readLimitFor(limit));
  const medications = needle
    ? (
        await Promise.all(
          templates.map((template) =>
            ctx.db
              .query("prescriptionTemplateMedications")
              .withIndex("by_template", (q) => q.eq("templateId", template._id))
              .collect(),
          ),
        )
      ).flat()
    : (
        await Promise.all(
          templates.map((template) =>
            ctx.db
              .query("prescriptionTemplateMedications")
              .withIndex("by_template", (q) => q.eq("templateId", template._id))
              .collect(),
          ),
        )
      ).flat();
  const medicationsByTemplate = new Map<
    string,
    Doc<"prescriptionTemplateMedications">[]
  >();
  for (const medication of medications) {
    const list = medicationsByTemplate.get(medication.templateId) ?? [];
    list.push(medication);
    medicationsByTemplate.set(medication.templateId, list);
  }

  const rows = templates
    .flatMap((template) => {
      if (template.deletedAt !== undefined) return [];
      const meds = (medicationsByTemplate.get(template._id) ?? []).sort(
        (a, b) => a.sortOrder - b.sortOrder,
      );
      const name = meds[0]?.drugName ?? template.name;
      const haystack = meds.flatMap((med) => [
        med.drugName,
        med.dosage,
        med.route,
        med.frequency,
        med.duration,
        med.specialInstructions,
      ]);

      return needle.length > 0 || matches(needle, template.name, ...haystack)
        ? [{ id: template._id, name }]
        : [];
    })
    .sort(byName);

  return rows.slice(0, limit);
}

async function searchExportJobs(
  ctx: ClinicQueryCtx,
  needle: string,
  limit: number,
): Promise<SearchResults["exportJobs"]> {
  const jobs = needle
    ? await ctx.db
        .query("exportJobs")
        .withSearchIndex("search_text", (q) =>
          q.search("searchText", needle).eq("clinicId", ctx.clinicId),
        )
        .take(readLimitFor(limit))
    : await ctx.db
        .query("exportJobs")
        .withIndex("by_clinic_and_created_at", (q) =>
          q.eq("clinicId", ctx.clinicId),
        )
        .order("desc")
        .take(readLimitFor(limit));
  const rows = jobs.flatMap((job) => {
    const label =
      job.fileName?.trim() && job.fileName.length > 0
        ? job.fileName
        : `${job.entityType} - ${job.format}`;

    return needle.length > 0 ||
      matches(
        needle,
        label,
        job.entityType,
        job.format,
        job.status,
        job.duration,
        job.fileName,
        job.search,
      )
      ? [{ id: job._id, name: label }]
      : [];
  });

  return rows.slice(0, limit);
}

export const unifiedEntitySearch = clinicQuery({
  args: {
    clinicId: v.optional(v.id("clinics")),
    search: v.string(),
    limitPerGroup: v.optional(v.number()),
    buckets: v.optional(v.array(searchBucketValidator)),
  },
  handler: async (ctx, args) => {
    const search = args.search.trim();
    const needle = normalize(search);
    const out = emptyResults();
    if (needle.length === 0 && !args.buckets?.length) {
      return out;
    }

    const wanted = new Set<SearchBucket>(args.buckets ?? SEARCH_BUCKETS);
    const limit = clampLimit(args.limitPerGroup, 5, 200);
    const run = async <K extends SearchBucket>(
      bucket: K,
      permission: PermissionString,
      load: () => Promise<SearchResults[K]>,
    ) => {
      if (wanted.has(bucket) && hasPermission(ctx.permissions, permission)) {
        out[bucket] = await load();
      }
    };

    await Promise.all([
      run("patients", PERMISSIONS.PATIENTS_READ, () =>
        searchPatients(ctx, search, limit),
      ),
      run("staff", PERMISSIONS.STAFF_READ, () =>
        searchStaff(ctx, needle, limit),
      ),
      run("branches", PERMISSIONS.BRANCHES_READ, () =>
        searchBranches(ctx, needle, limit),
      ),
      run("treatments", PERMISSIONS.TREATMENTS_READ, () =>
        searchTreatments(ctx, needle, limit),
      ),
      run("allergies", PERMISSIONS.ALLERGIES_READ, () =>
        searchAllergies(ctx, needle, limit),
      ),
      run("stockItems", PERMISSIONS.STOCK_READ, () =>
        searchStockItems(ctx, needle, limit),
      ),
      run("medicines", PERMISSIONS.MEDICINES_READ, () =>
        searchMedicines(ctx, needle, limit),
      ),
      run("exportJobs", PERMISSIONS.EXPORTS_READ, () =>
        searchExportJobs(ctx, needle, limit),
      ),
    ]);

    return out;
  },
});
