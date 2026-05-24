import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { FunctionArgs, FunctionReference, FunctionReturnType } from "convex/server";
import {
  getReservationsBranchesListParams,
  getReservationsPatientsListParams,
  getReservationsPatientsSummaryParams,
  RESERVATIONS_WARMUP_DENTISTS_SUMMARY_LIMIT,
} from "@naab/shared/warmup-reservations";
import {
  buildBranchListParams,
  buildFamilyListParams,
  buildInvoiceListParams,
  buildPatientListParams,
  buildReportListParams,
  buildStockListParams,
  buildStockSourceListParams,
  buildTablePageSourceParams,
  buildTreatmentListParams,
  getDashboardCashFlowParams,
  getDashboardTodayVisitsParams,
  getSalesStatsQueryParams,
  getVisitRangeForSearch,
  resolveStockBranchScope,
} from "./defaults";
import {
  WARMUP_PATH_SAVED_FILTER_FEATURE,
  type AppWarmupPath,
} from "@naab/shared/warmup-paths";
import type { WarmupQueryRef } from "./refs";
import type { WarmupClientHints, WarmupEntry } from "./types";
import { runWarmupQuery, type WarmupQueryRunner } from "./runner";

type WarmupQuery = FunctionReference<"query", "public">;
type WarmupRun = <Q extends WarmupQuery>(
  ref: WarmupQueryRef,
  query: Q,
  args: FunctionArgs<Q>,
) => Promise<void>;

const ACTIVE_BRANCH_LIST_ARGS = { isActive: true } as const;

function createWarmupRun(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
): WarmupRun {
  return (ref, query, args) =>
    runWarmupQuery(runner, entries, ref, query, args);
}

async function loadActiveBranchPage(
  runner: WarmupQueryRunner,
): Promise<FunctionReturnType<typeof api.branches.listPage>> {
  return (await runner.runQuery(
    api.branches.listPage,
    ACTIVE_BRANCH_LIST_ARGS,
  )) as FunctionReturnType<typeof api.branches.listPage>;
}

async function runListAndSource<Q extends WarmupQuery>(
  run: WarmupRun,
  ref: WarmupQueryRef,
  query: Q,
  listArgs: FunctionArgs<Q>,
): Promise<void> {
  await run(ref, query, listArgs);
  await run(ref, query, buildTablePageSourceParams() as FunctionArgs<Q>);
}

async function collectDashboardEntries(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  hints?: WarmupClientHints,
): Promise<void> {
  const run = createWarmupRun(runner, entries);
  const nowMs = Date.now();
  let stockOverviewArgs: { branchId?: string } = {};
  try {
    const branchPage = await loadActiveBranchPage(runner);
    const branchScope = resolveStockBranchScope(branchPage?.data ?? [], hints);
    if (branchScope) {
      stockOverviewArgs = { branchId: branchScope };
    }
  } catch {
    // Stock overview can warm without branch scope.
  }

  await run("dashboard:getKpiStats", api.dashboard.getKpiStats, {});
  await run(
    "dashboard:getCashFlow",
    api.dashboard.getCashFlow,
    getDashboardCashFlowParams(nowMs),
  );
  await run(
    "dashboard:getPopularTreatments",
    api.dashboard.getPopularTreatments,
    {},
  );
  await run(
    "dashboard:getStockOverviewForActiveClinic",
    api.dashboard.getStockOverviewForActiveClinic,
    stockOverviewArgs,
  );
  await run(
    "dashboard:getTodayVisits",
    api.dashboard.getTodayVisits,
    getDashboardTodayVisitsParams(nowMs, hints),
  );
  await run("dashboard:listPatients", api.dashboard.listPatients, {});
}

async function collectStockEntries(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  hints?: WarmupClientHints,
): Promise<void> {
  const run = createWarmupRun(runner, entries);
  const branchPage = await loadActiveBranchPage(runner);
  entries.push({
    ref: "branches:listPage",
    args: ACTIVE_BRANCH_LIST_ARGS,
    data: branchPage,
  });
  const branchScope = resolveStockBranchScope(branchPage?.data ?? [], hints);
  await run(
    "stockItems:listPageForActiveClinic",
    api.stockItems.listPageForActiveClinic,
    buildStockListParams(branchScope),
  );
  await run(
    "stockItems:listPageForActiveClinic",
    api.stockItems.listPageForActiveClinic,
    buildStockSourceListParams(branchScope),
  );
}

async function collectSettingsEntries(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
): Promise<void> {
  const run = createWarmupRun(runner, entries);
  await run("settings:getBackendVersion", api.settings.getBackendVersion, {});
  await run("branches:list", api.branches.list, {});
  await run(
    "accountDeletion:getEligibleOwners",
    api.accountDeletion.getEligibleOwners,
    {},
  );
  await run(
    "subscriptions:getForActiveClinic",
    api.subscriptions.getForActiveClinic,
    {},
  );
  await run("subscriptions:getPlans", api.subscriptions.getPlans, {});
}

async function collectReservationsWarmupEntries(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  nowMs: number,
  dentistId: Id<"dentists"> | null,
): Promise<void> {
  const run = createWarmupRun(runner, entries);
  await run(
    "visits:listDetailed",
    api.visits.listDetailed,
    getVisitRangeForSearch(nowMs),
  );
  await run("dentists:summary", api.dentists.summary, {
    page: 1,
    limit: RESERVATIONS_WARMUP_DENTISTS_SUMMARY_LIMIT,
    ...(dentistId ? { mustInclude: dentistId } : {}),
  });
  await run(
    "patients:list",
    api.patients.list,
    getReservationsPatientsListParams(),
  );
  await run(
    "patients:getSummary",
    api.patients.getSummary,
    getReservationsPatientsSummaryParams(),
  );
  await run(
    "branches:listPage",
    api.branches.listPage,
    getReservationsBranchesListParams(),
  );
}

export async function collectAppWarmupEntriesForPath(
  runner: WarmupQueryRunner,
  clinicId: Id<"clinics">,
  path: AppWarmupPath,
  hints?: WarmupClientHints,
  dentistId: Id<"dentists"> | null = null,
): Promise<WarmupEntry[]> {
  const entries: WarmupEntry[] = [];
  const run = createWarmupRun(runner, entries);
  const nowMs = Date.now();

  switch (path) {
    case "/":
    case "/dashboard":
      await collectDashboardEntries(runner, entries, hints);
      break;
    case "/patients":
      await run(
        "patients:list",
        api.patients.list,
        buildPatientListParams(nowMs),
      );
      break;
    case "/reservations":
      await collectReservationsWarmupEntries(
        runner,
        entries,
        nowMs,
        dentistId,
      );
      break;
    case "/sales": {
      const timezoneOffsetMinutes =
        hints?.timezoneOffsetMinutes ?? new Date(nowMs).getTimezoneOffset();
      await runListAndSource(
        run,
        "invoices:listDetailedPage",
        api.invoices.listDetailedPage,
        buildInvoiceListParams(),
      );
      await run(
        "dashboard:getSalesStats",
        api.dashboard.getSalesStats,
        getSalesStatsQueryParams(nowMs, timezoneOffsetMinutes),
      );
      break;
    }
    case "/stock":
      await collectStockEntries(runner, entries, hints);
      break;
    case "/stock/new":
      await run("branches:listPage", api.branches.listPage, {});
      break;
    case "/families":
      await run("families:list", api.families.list, buildFamilyListParams());
      break;
    case "/branches":
      await run(
        "branches:listPage",
        api.branches.listPage,
        buildBranchListParams(),
      );
      await run("branches:list", api.branches.list, {});
      break;
    case "/schedule": {
      const visitRange = getVisitRangeForSearch(nowMs);
      await run(
        "branches:listPage",
        api.branches.listPage,
        ACTIVE_BRANCH_LIST_ARGS,
      );
      await run("visits:listDetailed", api.visits.listDetailed, visitRange);
      break;
    }
    case "/staff":
      await run("clinicMembers:list", api.clinicMembers.list, {});
      break;
    case "/clinic":
      await run(
        "clinicOverview:getDentistInformation",
        api.clinicOverview.getDentistInformation,
        {},
      );
      await run(
        "clinicOverview:getFinancialSummary",
        api.clinicOverview.getFinancialSummary,
        {},
      );
      await run(
        "clinicOverview:listFinancialExpenses",
        api.clinicOverview.listFinancialExpenses,
        buildTablePageSourceParams(),
      );
      break;
    case "/treasury":
      await run("treasury:getSummary", api.treasury.getSummary, {});
      break;
    case "/reports":
      await runListAndSource(
        run,
        "exports:list",
        api.exports.list,
        buildReportListParams(),
      );
      break;
    case "/treatments":
      await run(
        "treatments:listPage",
        api.treatments.listPage,
        buildTreatmentListParams(),
      );
      break;
    case "/medicines": {
      const clinicArgs = { clinicId };
      await run("medicines:list", api.medicines.list, clinicArgs);
      await run(
        "medicines:listSuggestions",
        api.medicines.listSuggestions,
        clinicArgs,
      );
      break;
    }
    case "/allergies":
      await run("allergies:list", api.allergies.list, { clinicId });
      break;
    case "/settings":
      await collectSettingsEntries(runner, entries);
      break;
    case "/profile":
      break;
  }

  const savedFilterFeature = WARMUP_PATH_SAVED_FILTER_FEATURE[path];
  if (savedFilterFeature) {
    try {
      await run("savedFilters:list", api.savedFilters.list, {
        feature: savedFilterFeature,
      });
    } catch {
      // Nested runQuery can fail in some contexts; table data warmup still applies.
    }
  }

  return entries;
}
