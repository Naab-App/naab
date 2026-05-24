import type { Doc } from "../../_generated/dataModel";
import type { ClinicQueryCtx, PermissionString } from "../../functions";
import { PERMISSIONS } from "../../lib/rbac/constants";
import { getMemberStatus } from "../authz/membership";
import { filterAccessiblePatients } from "../authz/patients";
import { hasPermissionValue } from "@naab/shared/rbac";
import { getBranchPublicId } from "../branches";

export const SEARCH_BUCKETS = [
  "patients",
  "staff",
  "branches",
  "treatments",
  "allergies",
  "stockItems",
  "medicines",
  "exportJobs",
] as const;

const MAX_SEARCH_CANDIDATES = 500;

export type SearchBucket = (typeof SEARCH_BUCKETS)[number];
type NamedSearchResult = { id: string; name: string };
export type CommandPaletteSearchResults = {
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

export function emptyCommandPaletteResults(): CommandPaletteSearchResults {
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

function byName<T extends { name: string }>(a: T, b: T) {
  return a.name.localeCompare(b.name);
}

function readLimit(limit: number): number {
  return Math.min(limit * 10, MAX_SEARCH_CANDIDATES);
}

function withoutDeleted<T extends { deletedAt?: number }>(rows: T[]): T[] {
  return rows.filter((row) => row.deletedAt === undefined);
}

function uniqueById<T extends { _id: string }>(rows: T[][]): T[] {
  return [...new Map(rows.flat().map((row) => [row._id, row])).values()];
}

async function searchClinicEntities<T, R>(
  searchTerm: string | null,
  limit: number,
  load: {
    search: (term: string, take: number) => Promise<T[]>;
    list: (take: number) => Promise<T[]>;
  },
  map: (row: T) => R,
  refine: (rows: T[]) => T[] = (rows) => rows,
): Promise<R[]> {
  const take = readLimit(limit);
  const rows = searchTerm
    ? await load.search(searchTerm, take)
    : await load.list(take);
  return refine(rows).slice(0, limit).map(map);
}

async function getPatientRows(
  ctx: ClinicQueryCtx,
  searchTerm: string | null,
  limit: number,
  exactMatch: string,
): Promise<Doc<"patients">[]> {
  const take = readLimit(limit);

  if (searchTerm === null) {
    return await ctx.db
      .query("patients")
      .withIndex("by_clinic_deleted_full_name", (q) =>
        q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
      )
      .take(take);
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
      .take(take),
    ctx.db
      .query("patients")
      .withIndex("by_clinic_custom_id", (q) =>
        q.eq("clinicId", ctx.clinicId).eq("customId", exactMatch),
      )
      .take(take),
    ctx.db
      .query("patients")
      .withIndex("by_clinic_phone", (q) =>
        q.eq("clinicId", ctx.clinicId).eq("phone", exactMatch),
      )
      .take(take),
  ]);

  return uniqueById([nameMatches, customIdMatches, phoneMatches]);
}

async function searchPatients(
  ctx: ClinicQueryCtx,
  search: string,
  searchTerm: string | null,
  limit: number,
): Promise<CommandPaletteSearchResults["patients"]> {
  const rows = await filterAccessiblePatients(
    ctx,
    await getPatientRows(ctx, searchTerm, limit, search),
  );

  return rows
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .slice(0, limit)
    .map((patient) => ({
      id: patient._id,
      fullName: patient.fullName,
      customId: patient.customId ?? null,
    }));
}

async function searchStaff(
  ctx: ClinicQueryCtx,
  searchTerm: string | null,
  limit: number,
): Promise<CommandPaletteSearchResults["staff"]> {
  const take = readLimit(limit);
  const members = searchTerm
    ? await ctx.db
        .query("clinicMembers")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", searchTerm)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined),
        )
        .take(take)
    : await ctx.db
        .query("clinicMembers")
        .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
        .take(take);
  const rows = await Promise.all(
    members
      .filter(
        (member) =>
          member.deletedAt === undefined &&
          getMemberStatus(member) === "active",
      )
      .map(async (member) => {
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
    .sort((a, b) => a.user.name.localeCompare(b.user.name))
    .slice(0, limit);
}

async function searchBranches(
  ctx: ClinicQueryCtx,
  searchTerm: string | null,
  limit: number,
): Promise<CommandPaletteSearchResults["branches"]> {
  return searchClinicEntities(
    searchTerm,
    limit,
    {
      search: (term, take) =>
        ctx.db
          .query("branches")
          .withSearchIndex("search_text", (q) =>
            q
              .search("searchText", term)
              .eq("clinicId", ctx.clinicId)
              .eq("deletedAt", undefined),
          )
          .take(take),
      list: (take) =>
        ctx.db
          .query("branches")
          .withIndex("by_clinic_created_at", (q) =>
            q.eq("clinicId", ctx.clinicId),
          )
          .order("desc")
          .take(take),
    },
    (branch) => ({ id: getBranchPublicId(branch), name: branch.name }),
    (rows) => withoutDeleted(rows).sort((a, b) => b.createdAt - a.createdAt),
  );
}

async function searchTreatments(
  ctx: ClinicQueryCtx,
  searchTerm: string | null,
  limit: number,
): Promise<CommandPaletteSearchResults["treatments"]> {
  return searchClinicEntities(
    searchTerm,
    limit,
    {
      search: (term, take) =>
        ctx.db
          .query("treatments")
          .withSearchIndex("search_text", (q) =>
            q
              .search("searchText", term)
              .eq("clinicId", ctx.clinicId)
              .eq("deletedAt", undefined),
          )
          .take(take),
      list: (take) =>
        ctx.db
          .query("treatments")
          .withIndex("by_clinic_sort_order", (q) =>
            q.eq("clinicId", ctx.clinicId),
          )
          .take(take),
    },
    (treatment) => ({ id: treatment._id, name: treatment.name }),
    (rows) =>
      withoutDeleted(rows).sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
      ),
  );
}

async function searchAllergies(
  ctx: ClinicQueryCtx,
  searchTerm: string | null,
  limit: number,
): Promise<CommandPaletteSearchResults["allergies"]> {
  return searchClinicEntities(
    searchTerm,
    limit,
    {
      search: (term, take) =>
        ctx.db
          .query("allergies")
          .withSearchIndex("search_text", (q) =>
            q
              .search("searchText", term)
              .eq("clinicId", ctx.clinicId)
              .eq("deletedAt", undefined),
          )
          .take(take),
      list: (take) =>
        ctx.db
          .query("allergies")
          .withIndex("by_clinic_name", (q) => q.eq("clinicId", ctx.clinicId))
          .take(take),
    },
    (allergy) => ({ id: allergy._id, name: allergy.name }),
    (rows) => withoutDeleted(rows).sort(byName),
  );
}

async function searchStockItems(
  ctx: ClinicQueryCtx,
  searchTerm: string | null,
  limit: number,
): Promise<CommandPaletteSearchResults["stockItems"]> {
  return searchClinicEntities(
    searchTerm,
    limit,
    {
      search: (term, take) =>
        ctx.db
          .query("stockItems")
          .withSearchIndex("search_text", (q) =>
            q
              .search("searchText", term)
              .eq("clinicId", ctx.clinicId)
              .eq("deletedAt", undefined)
              .eq("isActive", true),
          )
          .take(take),
      list: (take) =>
        ctx.db
          .query("stockItems")
          .withIndex("by_clinic_name", (q) => q.eq("clinicId", ctx.clinicId))
          .take(take),
    },
    (item) => ({ id: item._id, name: item.name }),
    (rows) =>
      withoutDeleted(rows).filter((item) => item.isActive).sort(byName),
  );
}

async function searchMedicines(
  ctx: ClinicQueryCtx,
  searchTerm: string | null,
  limit: number,
): Promise<CommandPaletteSearchResults["medicines"]> {
  const take = readLimit(limit);
  const templates = searchTerm
    ? await ctx.db
        .query("prescriptionTemplates")
        .withSearchIndex("search_text", (q) =>
          q
            .search("searchText", searchTerm)
            .eq("clinicId", ctx.clinicId)
            .eq("deletedAt", undefined),
        )
        .take(take)
    : await ctx.db
        .query("prescriptionTemplates")
        .withIndex("by_clinic_name", (q) => q.eq("clinicId", ctx.clinicId))
        .take(take);
  const activeTemplates = withoutDeleted(templates);
  const primaryDrugByTemplate = new Map<string, string>();

  await Promise.all(
    activeTemplates.map(async (template) => {
      const medications = await ctx.db
        .query("prescriptionTemplateMedications")
        .withIndex("by_template", (q) => q.eq("templateId", template._id))
        .collect();
      const primaryDrug = medications.sort(
        (a, b) => a.sortOrder - b.sortOrder,
      )[0]?.drugName;
      if (primaryDrug) {
        primaryDrugByTemplate.set(template._id, primaryDrug);
      }
    }),
  );

  return activeTemplates
    .map((template) => ({
      id: template._id,
      name: primaryDrugByTemplate.get(template._id) ?? template.name,
    }))
    .sort(byName)
    .slice(0, limit);
}

function exportJobLabel(job: Doc<"exportJobs">): string {
  const fileName = job.fileName?.trim();
  if (fileName) {
    return fileName;
  }

  return `${job.entityType} - ${job.format}`;
}

async function searchExportJobs(
  ctx: ClinicQueryCtx,
  searchTerm: string | null,
  limit: number,
): Promise<CommandPaletteSearchResults["exportJobs"]> {
  return searchClinicEntities(
    searchTerm,
    limit,
    {
      search: (term, take) =>
        ctx.db
          .query("exportJobs")
          .withSearchIndex("search_text", (q) =>
            q.search("searchText", term).eq("clinicId", ctx.clinicId),
          )
          .take(take),
      list: (take) =>
        ctx.db
          .query("exportJobs")
          .withIndex("by_clinic_and_created_at", (q) =>
            q.eq("clinicId", ctx.clinicId),
          )
          .order("desc")
          .take(take),
    },
    (job) => ({ id: job._id, name: exportJobLabel(job) }),
  );
}

export async function runCommandPaletteSearch(
  ctx: ClinicQueryCtx,
  options: {
    search: string;
    searchTerm: string | null;
    limit: number;
    buckets?: SearchBucket[];
  },
): Promise<CommandPaletteSearchResults> {
  const out = emptyCommandPaletteResults();
  const wanted = new Set<SearchBucket>(options.buckets ?? SEARCH_BUCKETS);
  const { search, searchTerm, limit } = options;

  const run = async <K extends SearchBucket>(
    bucket: K,
    permission: PermissionString,
    load: () => Promise<CommandPaletteSearchResults[K]>,
  ) => {
    if (wanted.has(bucket) && hasPermissionValue(ctx.permissions, permission)) {
      out[bucket] = await load();
    }
  };

  await Promise.all([
    run("patients", PERMISSIONS.PATIENTS_READ, () =>
      searchPatients(ctx, search, searchTerm, limit),
    ),
    run("staff", PERMISSIONS.STAFF_READ, () =>
      searchStaff(ctx, searchTerm, limit),
    ),
    run("branches", PERMISSIONS.BRANCHES_READ, () =>
      searchBranches(ctx, searchTerm, limit),
    ),
    run("treatments", PERMISSIONS.TREATMENTS_READ, () =>
      searchTreatments(ctx, searchTerm, limit),
    ),
    run("allergies", PERMISSIONS.ALLERGIES_READ, () =>
      searchAllergies(ctx, searchTerm, limit),
    ),
    run("stockItems", PERMISSIONS.STOCK_READ, () =>
      searchStockItems(ctx, searchTerm, limit),
    ),
    run("medicines", PERMISSIONS.MEDICINES_READ, () =>
      searchMedicines(ctx, searchTerm, limit),
    ),
    run("exportJobs", PERMISSIONS.EXPORTS_READ, () =>
      searchExportJobs(ctx, searchTerm, limit),
    ),
  ]);

  return out;
}
