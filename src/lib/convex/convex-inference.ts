import type { api } from '@/lib/convex/convex-server-api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

/* --- Inferred from generated Convex public API (naab-be-convex) — keep in sync with backend. --- */

type _ClinicListSelection = FunctionReturnType<
  typeof api.clinics.listForSelection
>;
export type ConvexClinicSelectionItem = _ClinicListSelection[number];

export type ConvexCurrentUser = FunctionReturnType<
  typeof api.users.getCurrentUser
>;
export type ConvexActiveClinic = FunctionReturnType<
  typeof api.clinics.getActive
>;
export type ConvexAuthAccountSummary = FunctionReturnType<
  typeof api.users.listCurrentUserAuthAccounts
>[number];

export type ConvexCommandPaletteUnifiedEntitySearchResult = FunctionReturnType<
  typeof api.commandPalette.unifiedEntitySearch
>;

export type ConvexBranch = FunctionReturnType<typeof api.branches.get>;

export type ConvexClinicMemberRow = FunctionReturnType<
  typeof api.clinicMembers.list
>[number];

export type ConvexDentistDto = FunctionReturnType<
  typeof api.dentists.list
>['data'][number];

export type ConvexDashboardKpiStats = FunctionReturnType<
  typeof api.dashboard.getKpiStats
>;
export type ConvexDashboardPopularTreatments = FunctionReturnType<
  typeof api.dashboard.getPopularTreatments
>;
export type ConvexDashboardCashFlow = FunctionReturnType<
  typeof api.dashboard.getCashFlow
>;
export type ConvexDashboardSalesStats = FunctionReturnType<
  typeof api.dashboard.getSalesStats
>;
export type ConvexDashboardListPatientsResult = FunctionReturnType<
  typeof api.dashboard.listPatients
>;
export type ConvexDashboardTodayVisit = FunctionReturnType<
  typeof api.dashboard.getTodayVisits
>[number];
export type ConvexDashboardPatientRow = FunctionReturnType<
  typeof api.dashboard.listPatients
>['page'][number];

type _StockOverview = FunctionReturnType<
  typeof api.dashboard.getStockOverviewForActiveClinic
>;
export type ConvexDashboardStockOverviewCounts = _StockOverview['counts'];
export type ConvexDashboardStockOverviewCriticalItem =
  _StockOverview['criticalItems'][number];
export type ConvexDashboardStockOverviewBranch =
  _StockOverview['branches'][number];
export type ConvexDashboardStockOverview = _StockOverview;

type _StockList = FunctionReturnType<
  typeof api.stockItems.listPageForActiveClinic
>;
export type ConvexStockListResponse = _StockList;
export type ConvexStockItemListItem = _StockList['data'][number];
export type ConvexStockStatus = ConvexStockItemListItem['status'];
export type ConvexStockItem = FunctionReturnType<
  typeof api.stockItems.getForActiveClinic
>;
export type ConvexStockBranchStock = FunctionReturnType<
  typeof api.stockItems.getForActiveClinic
>['branchStocks'][number];
export type ConvexStockBranchStockListResponse = FunctionReturnType<
  typeof api.stockItems.getBranchStocksForActiveClinic
>;
export type ConvexStockBulkRestockResponse = FunctionReturnType<
  typeof api.stockItems.bulkRestockForActiveClinic
>;

export type ConvexPendingInvitation = FunctionReturnType<
  typeof api.invitations.listMine
>[number];

export type ConvexClinicRole = FunctionReturnType<
  typeof api.roles.listForClinic
>[number];

export type ConvexMedicine = FunctionReturnType<
  typeof api.medicines.list
>['data'][number];
type _TreatPage = FunctionReturnType<typeof api.treatments.listPage>;
export type ConvexTreatment = _TreatPage['data'][number];
export type ConvexTreatmentListResponse = _TreatPage;
type _TreatSummary = FunctionReturnType<typeof api.treatments.summary>;
export type ConvexTreatmentSummary = _TreatSummary['data'][number];

type _MedSuggest = FunctionReturnType<typeof api.medicines.listSuggestions>;
export type ConvexMedicationSuggestion = _MedSuggest['data'][number];

/* Invoices: paginated list is the canonical read model */
type _InvListPage = FunctionReturnType<typeof api.invoices.listDetailedPage>;
type _InvArgs = FunctionArgs<typeof api.invoices.listDetailedPage>;
export type ConvexInvoiceListResponse = _InvListPage;
export type ConvexInvoiceReadModel = _InvListPage['data'][number];
export type ConvexInvoiceStatus = ConvexInvoiceReadModel['status'];
export type ConvexInvoiceSortBy = NonNullable<NonNullable<_InvArgs>['sortBy']>;
export type ConvexInvoicePersonSummary = NonNullable<
  ConvexInvoiceReadModel['patient']
>;
export type ConvexInvoiceVisitDetails = NonNullable<
  ConvexInvoiceReadModel['visitDetails']
>;
export type ConvexInvoiceVisitSummary = NonNullable<
  ConvexInvoiceReadModel['visit']
>;
export type ConvexInvoiceTreatmentRow =
  ConvexInvoiceReadModel['treatments'][number];
export type ConvexInvoicePayment = ConvexInvoiceReadModel['payments'][number];
export type ConvexInvoiceTreatmentPlanSummary = NonNullable<
  ConvexInvoiceReadModel['treatmentPlan']
>;

export type ConvexNotification = FunctionReturnType<
  typeof api.notifications.listMine
>[number];

export type ConvexUserPreferences = FunctionReturnType<
  typeof api.userPreferences.getMy
>;
export type ConvexUserPreferencesUpdateArgs = FunctionArgs<
  typeof api.userPreferences.updateMy
>;

type _Perms = FunctionReturnType<
  typeof api.memberPermissions.getGrouped
>['groups'];
export type ConvexPermissionGroup = _Perms[number];
export type ConvexPermissionItem = _Perms[number]['permissions'][number];
type _PermsResult = FunctionReturnType<typeof api.memberPermissions.getGrouped>;
export type ConvexGroupedPermissionsResponse = _PermsResult;
export type ConvexMemberPermissionsResponse = FunctionReturnType<
  typeof api.memberPermissions.getMember
>;

export type ConvexToothHistoryResponse = FunctionReturnType<
  typeof api.visits.getToothHistoryByPatient
>;
export type ConvexBugReportDetail = FunctionReturnType<
  typeof api.bugReports.get
>;
export type ConvexReplayBookmark = FunctionReturnType<
  typeof api.bugReports.listReplayBookmarks
>['bookmarks'][number];
export type ConvexSavedFilter = FunctionReturnType<
  typeof api.savedFilters.list
>[number];

type _FamilyGet = FunctionReturnType<typeof api.families.get>;
export type ConvexFamilyMember = NonNullable<_FamilyGet['members']>[number];
export type ConvexFamilyDto = FunctionReturnType<
  typeof api.families.list
>['data'][number];
type _FamList = FunctionReturnType<typeof api.families.list>;
export type ConvexFamilyListMeta = _FamList['meta'];
export type ConvexFamilyListResponse = _FamList;

type _Tsum = FunctionReturnType<typeof api.treasury.getSummary>;
export type ConvexTreasurySummaryDentistRow = _Tsum['byDentist'][number];
export type ConvexTreasurySummaryTransactionRow =
  _Tsum['recentTransactions'][number];
export type ConvexTreasurySummary = _Tsum;
export type ConvexTreasuryDentistEarning = _Tsum['byDentist'][number];
export type ConvexTreasuryRecentTransaction =
  _Tsum['recentTransactions'][number];

export type GetActiveCurrencyConversionResponse = FunctionReturnType<
  typeof api.currencyConversions.getActive
>;
