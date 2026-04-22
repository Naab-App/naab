import type {
  ExportDownloadUrlResponse,
  ExportJobListResponse,
  ExportJobResponse
} from '@/@types/pages/_app/reports';
import type {
  DentistListResponse,
  DentistResponse,
  DentistScheduleResponse,
  DentistSummaryListResponse
} from '@/lib/domain-types/dentists';
import type { Expense, ExpenseListResponse } from '@/lib/domain-types/expenses';
import type { PrescriptionResponse } from '@/lib/domain-types/prescriptions';
import type {
  PatientAttachment,
  PatientAttachmentListResponse
} from '@/lib/domain-types/patient-attachments';
import type { UploadConfigResponse } from '@/lib/domain-types/uploads';
import type {
  BranchStockResponse,
  BranchStockListResponse,
  BulkRestockResponse,
  CategoriesResponse,
  StockItemListResponse,
  StockItemResponse,
  VendorsResponse
} from '@/lib/domain-types/stock';
import type {
  CreateTreatmentPlanResponse,
  TreatmentPlanResponse,
  TreatmentPlansListResponse,
  UpdateTreatmentPlanResponse
} from '@/lib/domain-types/treatment-plans';
import type {
  BatchSyncResponse,
  PatientPunctualityResponse,
  ToothHistoryResponse,
  ToothTreatmentResponse,
  VisitListResponse,
  VisitResponse
} from '@/lib/domain-types/visits';
import { anyApi } from 'convex/server';
import type { FunctionReference } from 'convex/server';
import type { Value } from 'convex/values';

export interface ConvexCurrentUser {
  _id: string;
  _creationTime: number;
  name?: string;
  image?: string;
  email?: string;
  emailVerificationTime?: number;
  phone?: string;
  phoneVerificationTime?: number;
  isAnonymous?: boolean;
  firstName?: string;
  lastName?: string;
}

interface ConvexAuthAccountSummary {
  providerId: string;
  providerAccountId: string;
}

type ConvexMemberStatus = 'pending' | 'active';

export interface ConvexCommandPaletteUnifiedEntitySearchResult {
  patients: Array<{
    id: string;
    fullName: string;
    customId: string | null;
  }>;
  branches: Array<{ id: string; name: string }>;
  treatments: Array<{ id: string; name: string }>;
  allergies: Array<{ id: string; name: string }>;
  stockItems: Array<{ id: string; name: string }>;
  medicines: Array<{ id: string; name: string }>;
  exportJobs: Array<{ id: string; name: string }>;
}

export interface ConvexClinicSelectionItem {
  id: string;
  memberId: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
  status: ConvexMemberStatus;
  isActive: boolean;
  hasAccess: boolean;
  isTrialExpired: boolean;
}

export interface ConvexActiveClinic {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
}

export interface ConvexBranch {
  id: string;
  clinicId: string;
  name: string;
  code: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  isMain: boolean;
  isActive: boolean;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

interface ConvexBranchListResponse {
  data: ConvexBranch[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface ConvexClinicMemberUser {
  _id: string;
  name?: string;
  email?: string;
  image?: string;
  firstName?: string;
  lastName?: string;
}

export interface ConvexMemberOverride {
  id: string;
  permission: string;
  effect: 'grant' | 'revoke';
}

export interface ConvexClinicMemberRow {
  memberId: string;
  userId: string;
  user: ConvexClinicMemberUser | null;
  roleId: string;
  role: string | null;
  status: ConvexMemberStatus;
  invitedBy: string | null;
  invitedAt: number | null;
  acceptedAt: number | null;
  joinedAt: number;
  dentistId: string | null;
  commissionRate: number | null;
  overrides: ConvexMemberOverride[];
}

/** Matches `dentists.promoteMember` / list row DTO used on the staff flow. */
export interface ConvexDentistDto {
  id: string;
  memberId: string;
  userId: string;
  licenseNumber: string | null;
  specialization: string | null;
  phone: string | null;
  bio: string | null;
  commissionRate: number;
  color: string;
  organizationId: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  createdAt: string;
  updatedAt: string;
}

/** Dentist-scoped dashboard KPI payload from `dashboard.getKpiStats`. */
export interface ConvexDashboardKpiStats {
  revenue: {
    total: number;
    paymentsCount: number;
  };
  outstandingInvoices: {
    total: number;
    count: number;
  };
  myPatients: {
    count: number;
  };
}

/** Clinic-wide treasury summary from `treasury.getSummary` (KPIs + leaderboards). */
export interface ConvexTreasurySummaryDentistRow {
  dentistId: string;
  dentistName: string;
  /** Display percent 0–100 (matches `DentistEarning` / UI). */
  commissionRate: number;
  totalEarnings: string;
  procedureCount: number;
}

export interface ConvexTreasurySummaryTransactionRow {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  patientName: string;
  totalAmount: string;
  clinicShare: string;
  dentistShare: string;
  receivedAt: string;
}

export interface ConvexTreasurySummary {
  totalRevenue: string;
  clinicRevenue: string;
  dentistPayouts: string;
  totalExpenses: string;
  netClinicRevenue: string;
  byDentist: ConvexTreasurySummaryDentistRow[];
  recentTransactions: ConvexTreasurySummaryTransactionRow[];
}

/** Dentist-scoped treatment leaderboard from `dashboard.getPopularTreatments`. */
export interface ConvexDashboardPopularTreatments {
  data: Array<{ title: string; count: number }>;
}

/** Cash-flow buckets from `dashboard.getCashFlow` (amounts are numbers in clinic currency). */
export interface ConvexDashboardCashFlowBucket {
  periodStart: string;
  periodEnd: string;
  label: string;
  amount: number;
  expense: number;
}

export interface ConvexDashboardCashFlow {
  data: ConvexDashboardCashFlowBucket[];
  total: number;
  totalExpense: number;
}

/** Sales page stats from `dashboard.getSalesStats` (amounts in clinic currency, not yet formatted). */
export interface ConvexDashboardSalesStats {
  totalSales: number;
  totalPayments: number;
  totalUnpaid: number;
  period: { start: string; end: string };
}

/** Clinic treasury from `treasury.getSummary` (string amounts, same shape as the legacy REST DTO). */
export interface ConvexTreasuryDentistEarning {
  dentistId: string;
  dentistName: string;
  commissionRate: number;
  totalEarnings: string;
  procedureCount: number;
}

export interface ConvexTreasuryRecentTransaction {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  patientName: string;
  totalAmount: string;
  clinicShare: string;
  dentistShare: string;
  receivedAt: string;
}

export interface ConvexTreasurySummary {
  totalRevenue: string;
  clinicRevenue: string;
  dentistPayouts: string;
  totalExpenses: string;
  netClinicRevenue: string;
  byDentist: ConvexTreasuryDentistEarning[];
  recentTransactions: ConvexTreasuryRecentTransaction[];
}

/** Dentist-scoped dashboard patient row from `dashboard.listPatients`. */
export interface ConvexDashboardPatientRow {
  id: string;
  fullName: string;
  customId: string | null;
  phone: string | null;
  gender: 'male' | 'female' | 'other' | null;
  isActive: boolean;
  status: 'active' | 'inactive';
  lastVisitAt: number | null;
  createdAt: number;
}

export interface ConvexDashboardListPatientsResult {
  page: ConvexDashboardPatientRow[];
  isDone: boolean;
  continueCursor: string;
  totalCount: number;
}

/** Dentist-scoped rows from `dashboard.getTodayVisits` (today’s non-terminal visits). */
export interface ConvexDashboardTodayVisit {
  id: string;
  patientId: string;
  dentistId: string;
  branchId: string;
  organizationId: string;
  patientName: string;
  dentistName: string;
  status: 'draft' | 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  scheduledAt: number;
  endTime: number | null;
  patientArrivedAt: number | null;
  title: string | null;
  notes: string | null;
  totalPrice: number;
  invoiceId: string | null;
  invoiceStatus:
    | 'draft'
    | 'pending'
    | 'partial'
    | 'paid'
    | 'cancelled'
    | null;
  invoicePaidAmount: number | null;
}

export type ConvexStockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface ConvexDashboardStockOverviewCounts {
  total: number;
  available: number;
  lowStock: number;
  outOfStock: number;
}

export interface ConvexDashboardStockOverviewCriticalItem {
  stockItemId: string;
  stockItemName: string;
  branchId: string;
  branchName: string;
  quantity: number;
  assetValue: string;
  status: Extract<ConvexStockStatus, 'low_stock' | 'out_of_stock'>;
}

export interface ConvexDashboardStockOverviewBranch {
  id: string;
  name: string;
  code: string;
  address: string | null;
}

export interface ConvexDashboardStockOverview {
  counts: ConvexDashboardStockOverviewCounts;
  criticalItems: ConvexDashboardStockOverviewCriticalItem[];
  branches: ConvexDashboardStockOverviewBranch[];
}

export interface ConvexStockBranchStock {
  id: string;
  stockItemId: string;
  branchId: string;
  branchName: string;
  quantity: number;
  status: ConvexStockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ConvexStockItemListItem {
  id: string;
  organizationId: string;
  name: string;
  sku: string | null;
  category: string | null;
  vendor: string | null;
  quantity: number;
  totalQuantity: number;
  lowStockThreshold: number;
  status: ConvexStockStatus;
  assetValue: string;
  imageStorageId: string | null;
  imageUrl: string | null;
  description: string | null;
  tags: string[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConvexStockItem extends ConvexStockItemListItem {
  unit: string | null;
  isActive: boolean;
  branchStocks: ConvexStockBranchStock[];
}

export interface ConvexStockListResponse {
  data: ConvexStockItemListItem[];
  meta: ConvexListMeta;
}

export interface ConvexStockBranchStockListResponse {
  data: ConvexStockBranchStock[];
}

export interface ConvexStockBulkRestockResponse {
  success: boolean;
  updatedCount: number;
  branchId: string;
  expenseId?: string;
}

export interface ConvexPendingInvitation {
  memberId: string;
  clinic: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
  };
  role: string | null;
  invitedAt: number;
  invitedBy: {
    id: string;
    name: string | null;
    email: string | null;
  } | null;
}

export interface ConvexClinicRole {
  _id: string;
  _creationTime: number;
  name: string;
  description?: string;
  clinicId: string | null;
  isSystem: boolean;
  permissions: string[];
}

type ConvexSubscriptionState =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'unpaid'
  | 'paused'
  | 'none';

type ConvexSubscriptionPlan = 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';

interface ConvexSubscriptionLimits {
  maxBranches: number;
  maxDentists: number;
  maxPatients: number;
  maxVisits: number;
  maxStorageMb: number;
  maxTeamMembers: number;
}

interface ConvexSubscriptionUsage {
  branches: number;
  dentists: number;
  patients: number;
  visits: number;
  storageMb: number;
  teamMembers: number;
}

interface ConvexSubscriptionUsageDetail {
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  percentUsed: number;
}

interface ConvexSubscriptionUsageResponse {
  branches: ConvexSubscriptionUsageDetail;
  dentists: ConvexSubscriptionUsageDetail;
  patients: ConvexSubscriptionUsageDetail;
  visits: ConvexSubscriptionUsageDetail;
  teamMembers: ConvexSubscriptionUsageDetail;
}

interface ConvexClinicSubscriptionInfo {
  clinicId: string;
  plan: ConvexSubscriptionPlan;
  status: ConvexSubscriptionState;
  limits: ConvexSubscriptionLimits;
  usage: ConvexSubscriptionUsage;
  billingReferenceId: string | null;
  trialEnd: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
  isTrialExpired: boolean;
  isInGracePeriod: boolean;
  gracePeriodEnd: string | null;
  hasAccess: boolean;
}

interface ConvexSubscriptionPlanItem {
  id: ConvexSubscriptionPlan;
  name: string;
  trialDays: number;
  limits: ConvexSubscriptionLimits;
}

export interface ConvexMedicine {
  id: string;
  clinicId: string;
  name: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
  medicationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ConvexTreatment {
  id: string;
  organizationId: string;
  name: string;
  code: string | null;
  description: string | null;
  color: string;
  price: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConvexTreatmentSummary {
  id: string;
  name: string;
  code: string | null;
  color: string;
  price: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ConvexTreatmentListResponse {
  data: ConvexTreatment[];
  meta: ConvexListMeta;
}

export interface ConvexMedicationSuggestion {
  drugName: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
}

export type ConvexInvoiceStatus =
  | 'draft'
  | 'pending'
  | 'partial'
  | 'paid'
  | 'overdue'
  | 'cancelled';

export type ConvexInvoiceSortBy =
  | 'createdAt'
  | 'invoiceNumber'
  | 'totalAmount'
  | 'balance'
  | 'status'
  | 'patientName'
  | 'address'
  | 'dentistName';

export interface ConvexListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ConvexInvoicePersonSummary {
  id: string;
  fullName: string;
  address: string | null;
}

export interface ConvexInvoiceVisitDetails {
  id: string;
  title: string | null;
  dentistName: string | null;
}

export interface ConvexInvoiceVisitSummary {
  id: string;
  dentistId: string;
  branchId: string;
  title: string | null;
  status: 'draft' | 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  scheduledAt?: string;
  startTime: string | null;
  totalPrice: string;
  dentistName: string | null;
  commissionRate: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConvexInvoiceTreatmentRow {
  id: string;
  treatmentName: string;
  toothNumber: number;
  effectivePrice: string;
  dentistId?: string;
}

export interface ConvexInvoicePayment {
  id: string;
  invoiceId: string;
  patientId: string;
  organizationId: string;
  paymentNumber: number;
  amount: string;
  paymentMethod: string;
  sourceType: string;
  isReadOnly: boolean;
  reference: string | null;
  receivedAt: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  viewerDentistShare?: string;
}

export interface ConvexInvoiceTreatmentPlanSummary {
  id: string;
  title: string | null;
}

export interface ConvexInvoiceReadModel {
  id: string;
  invoiceNumber: string;
  patientId: string;
  organizationId: string;
  visitId: string | null;
  treatmentPlanId: string | null;
  title: string;
  totalAmount: string;
  paidAmount: string;
  balance: string;
  status: ConvexInvoiceStatus;
  billingTargetType: 'visit' | 'treatment_plan';
  patient: ConvexInvoicePersonSummary | null;
  billingPatient: ConvexInvoicePersonSummary | null;
  visitDetails: ConvexInvoiceVisitDetails | null;
  visit: ConvexInvoiceVisitSummary | null;
  treatmentPlan: ConvexInvoiceTreatmentPlanSummary | null;
  visits: ConvexInvoiceVisitSummary[];
  treatments: ConvexInvoiceTreatmentRow[];
  payments: ConvexInvoicePayment[];
  totalDurationMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface ConvexInvoiceListResponse {
  data: ConvexInvoiceReadModel[];
  meta: ConvexListMeta;
}

export type ConvexNotificationMetadataValue =
  | string
  | number
  | boolean
  | null
  | ConvexNotificationMetadataValue[]
  | {
      [key: string]: ConvexNotificationMetadataValue;
    };

export interface ConvexNotificationMetadata {
  [key: string]: ConvexNotificationMetadataValue;
}

export interface ConvexNotification {
  _id: string;
  _creationTime: number;
  userId: string;
  clinicId: string | null;
  actorUserId: string | null;
  type: string;
  title: string;
  body: string | null;
  actionUrl: string | null;
  entityType: string | null;
  entityId: string | null;
  metadata?: ConvexNotificationMetadata;
  groupKey: string | null;
  isRead: boolean;
  readAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface ConvexTableColumnPreference {
  columnId: string;
  visible: boolean;
}

export interface ConvexTablePreference {
  columnOrder: ConvexTableColumnPreference[];
}

export interface ConvexUserPreferences {
  id: string | null;
  userId: string;
  appearance: {
    language: 'en' | 'ar' | 'system';
    primaryColor: string;
    foregroundOverride: 'auto' | 'dark' | 'light';
    fontSize: 'small' | 'medium' | 'large';
    theme: 'light' | 'dark' | 'system';
    starredColors: string[];
    sidebar: 'open' | 'closed' | 'remember';
    sidebarLastOpen: boolean;
    hideNumbers: boolean;
    openCommandPaletteOnType: boolean;
    reduceMotion: boolean;
    unsavedChangesBehaviour: 'ask' | 'discard';
    calendarZoom: number;
    useVisits: boolean;
    alwaysShowNumpad: boolean;
  };
  calendar: {
    view: 'range' | 'month' | 'doctor';
    rangeDays: 1 | 2 | 3 | 4 | 5 | 6 | 7;
    timeZone: string;
    timeZoneMode: 'system' | 'manual';
  };
  tablePreferences: Record<string, ConvexTablePreference>;
  createdAt: number | null;
  updatedAt: number | null;
}

export type ConvexUserPreferencesUpdateArgs = Record<
  string,
  Value | undefined
> & {
  language?: 'en' | 'ar' | 'system';
  primaryColor?: string;
  foregroundOverride?: 'auto' | 'dark' | 'light';
  fontSize?: 'small' | 'medium' | 'large';
  theme?: 'light' | 'dark' | 'system';
  starredColors?: string[];
  sidebar?: 'open' | 'closed' | 'remember';
  sidebarLastOpen?: boolean;
  hideNumbers?: boolean;
  openCommandPaletteOnType?: boolean;
  reduceMotion?: boolean;
  unsavedChangesBehaviour?: 'ask' | 'discard';
  calendarZoom?: number;
  useVisits?: boolean;
  alwaysShowNumpad?: boolean;
  calendarView?: 'range' | 'month' | 'doctor';
  calendarRangeDays?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  calendarTimeZone?: string;
  calendarTimeZoneMode?: 'system' | 'manual';
  tablePreferences?: Record<
    string,
    {
      columnOrder: Array<{
        columnId: string;
        visible: boolean;
      }>;
    }
  >;
};

export interface ConvexPermissionItem {
  id: string;
  name: string;
  description: string | null;
  resource: string;
  action: string;
  createdAt: string;
}

export interface ConvexPermissionGroup {
  resource: string;
  permissions: ConvexPermissionItem[];
}

export interface ConvexGroupedPermissionsResponse {
  groups: ConvexPermissionGroup[];
}

export interface ConvexMemberPermissionsResponse {
  memberId: string;
  role: string;
  hasCustomPermissions: boolean;
  permissions: string[];
  rolePermissions: string[];
}

type ConvexPatientGender = 'male' | 'female' | 'other';

type ConvexPatientDentitionType = 'adult' | 'child';

type ConvexPatientDashboardStatus =
  | 'active'
  | 'followUp'
  | 'completed'
  | 'inactive';

interface ConvexPatientFamilySummary {
  id: string;
  name: string | null;
}

interface ConvexPatientAllergy {
  id: string;
  allergyId: string;
  name: string;
  description: string | null;
  dangerLevel: 'danger' | 'normal';
}

interface ConvexPatient {
  id: string;
  customId: string | null;
  fullName: string;
  phone: string | null;
  email: string | null;
  dateOfBirth: string | null;
  age: number | null;
  gender: ConvexPatientGender | null;
  dentitionType: ConvexPatientDentitionType;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  photoUrl: string | null;
  notes: string | null;
  familyId: string | null;
  family: ConvexPatientFamilySummary | null;
  primaryDentistId: string | null;
  userId: string | null;
  organizationId: string;
  linkCode: string;
  linkToken: string;
  isActive: boolean;
  status: ConvexPatientDashboardStatus;
  balance: number;
  totalInvoiced: number;
  totalPaid: number;
  totalUnpaid: number;
  availableBalance: number;
  visitCount: number;
  lastVisitAt: string | null;
  allergies: ConvexPatientAllergy[];
  hasDangerAllergy: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ConvexPatientListResponse {
  data: ConvexPatient[];
  meta: ConvexListMeta;
}

interface ConvexPatientSummaryItem {
  id: string;
  customId: string | null;
  fullName: string;
  photoUrl: string | null;
}

interface ConvexPatientSummaryListResponse {
  data: ConvexPatientSummaryItem[];
  meta: ConvexListMeta;
}

interface ConvexPatientDentist {
  id: string;
  userId: string;
  specialization: string | null;
  color: string;
  user: {
    id: string;
    name: string;
    image: string | null;
  } | null;
}

interface ConvexAllergy {
  id: string;
  name: string;
  description: string | null;
  dangerLevel: 'danger' | 'normal';
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

interface ConvexAllergyListResponse {
  data: ConvexAllergy[];
}

interface ConvexPatientAllergyListResponse {
  data: ConvexPatientAllergy[];
}

interface ConvexToothHistoryItem {
  id: string;
  toothNumber: number;
  treatmentId: string;
  treatmentName: string;
  treatmentColor: string;
  treatmentCode: string | null;
  effectivePrice: number;
  visitId: string;
  visitTitle: string | null;
  visitStatus: string;
  visitDate: string | null;
  dentistName: string | null;
}

export interface ConvexToothHistoryResponse {
  data: ConvexToothHistoryItem[];
}

/** `bugReports.get` / `bugReports.create` DTO (matches Convex `BugReportDetailDto`). */
export interface ConvexBugReportDetail {
  id: string;
  organizationId: string;
  reportedByUserId: string | null;
  title: string;
  description: string | null;
  currentUrl: string;
  reportedByName: string;
  reportedByEmail: string;
  recordedAt: string;
  durationMs: number;
  eventCount: number;
  replayContentType: 'application/json' | 'application/gzip';
  replaySizeBytes: number;
  userAgent: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConvexReplayBookmark {
  id: string;
  offsetMs: number;
  title: string;
  description: string | null;
  createdAt: string;
}

export interface ConvexSavedFilter {
  id: string;
  name: string;
  feature: string;
  filterData: unknown;
  organizationId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConvexFamilyMember {
  id: string;
  fullName: string;
  isHead: boolean;
}

export interface ConvexFamilyDto {
  id: string;
  name: string;
  headPatientId: string | null;
  headPatientName: string | null;
  organizationId: string;
  memberCount: number;
  members?: ConvexFamilyMember[];
  createdAt: string;
  updatedAt: string;
}

export interface ConvexFamilyListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ConvexFamilyListResponse {
  data: ConvexFamilyDto[];
  meta: ConvexFamilyListMeta;
}

interface PublicApiType {
  allergies: {
    list: FunctionReference<
      'query',
      'public',
      {
        clinicId: string;
        dangerLevel?: 'danger' | 'normal';
        filter?: string;
        search?: string;
        sortBy?: 'name' | 'dangerLevel' | 'description' | 'createdAt';
        sortOrder?: 'asc' | 'desc';
      },
      ConvexAllergyListResponse
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        name: string;
        description?: string | null;
        dangerLevel: 'danger' | 'normal';
      },
      ConvexAllergy
    >;
    update: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        allergyId: string;
        name?: string;
        description?: string | null;
        dangerLevel?: 'danger' | 'normal';
      },
      ConvexAllergy
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; allergyId: string },
      { allergyId: string }
    >;
  };
  clinics: {
    create: FunctionReference<
      'mutation',
      'public',
      {
        name: string;
        slug: string;
        logo?: string;
      },
      { clinicId: string }
    >;
    listForSelection: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexClinicSelectionItem[]
    >;
    getActive: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexActiveClinic | null
    >;
    setActive: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      { clinicId: string }
    >;
    clearActive: FunctionReference<
      'mutation',
      'public',
      Record<string, never>,
      { clinicId: null }
    >;
    get: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      {
        _id: string;
        _creationTime: number;
        name: string;
        slug: string;
        logo?: string;
        logoStorageId?: string;
        currency: string;
        ownerId: string;
        createdAt: number;
        updatedAt: number;
      }
    >;
    leave: FunctionReference<
      'mutation',
      'public',
      Record<string, never>,
      { clinicId: string; memberId: string; success: boolean }
    >;
    checkSlug: FunctionReference<
      'query',
      'public',
      { slug: string },
      { available: boolean; slug: string }
    >;
    transferOwnership: FunctionReference<
      'mutation',
      'public',
      { newOwnerId: string; password: string },
      { success: true; message: string }
    >;
  };
  settings: {
    updateCurrentUser: FunctionReference<
      'mutation',
      'public',
      { name?: string; image?: string | null },
      ConvexCurrentUser
    >;
    updateClinicProfile: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; name?: string; logo?: string | null },
      ConvexActiveClinic
    >;
  };
  accountDeletion: {
    getOwnedClinics: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      {
        clinics: Array<{ id: string; name: string; slug: string }>;
        isOwner: boolean;
      }
    >;
    getEligibleOwners: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      {
        owners: Array<{
          id: string;
          userId: string;
          name: string;
          email: string;
          image: string | null;
          organizationId: string;
          organizationName: string;
          role: string;
        }>;
      }
    >;
    initiate: FunctionReference<
      'mutation',
      'public',
      { confirmEmail: string; newOwnerId?: string },
      {
        success: true;
        message: string;
        clinicsDeleted: boolean;
        ownershipTransferred: boolean;
      }
    >;
  };
  currencyConversions: {
    create: FunctionReference<
      'mutation',
      'public',
      {
        targetCurrency: 'ILS' | 'USD';
        rate: string;
        idempotencyKey?: string;
        note?: string;
      },
      {
        id: string;
        organizationId: string;
        fromCurrency: string;
        toCurrency: string;
        rate: string;
        status: string;
        requestedAt: string;
        startedAt: string | null;
        completedAt: string | null;
        errorMessage: string | null;
        affectedRowCounts: Record<string, number> | null;
        note: string | null;
      }
    >;
    get: FunctionReference<
      'query',
      'public',
      { conversionId: string },
      {
        id: string;
        organizationId: string;
        fromCurrency: string;
        toCurrency: string;
        rate: string;
        status: string;
        requestedAt: string;
        startedAt: string | null;
        completedAt: string | null;
        errorMessage: string | null;
        affectedRowCounts: Record<string, number> | null;
        note: string | null;
      }
    >;
    getActive: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      {
        id: string;
        organizationId: string;
        fromCurrency: string;
        toCurrency: string;
        rate: string;
        status: string;
        requestedAt: string;
        startedAt: string | null;
        completedAt: string | null;
        errorMessage: string | null;
        affectedRowCounts: Record<string, number> | null;
        note: string | null;
      } | null
    >;
  };
  commandPalette: {
    unifiedEntitySearch: FunctionReference<
      'query',
      'public',
      {
        clinicId: string;
        search: string;
        limitPerGroup?: number;
      },
      ConvexCommandPaletteUnifiedEntitySearchResult
    >;
  };
  dashboard: {
    getKpiStats: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexDashboardKpiStats
    >;
    getPopularTreatments: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexDashboardPopularTreatments
    >;
    getCashFlow: FunctionReference<
      'query',
      'public',
      {
        period?: 'weekly' | 'monthly';
        referenceTimestamp: number;
      },
      ConvexDashboardCashFlow
    >;
    getSalesStats: FunctionReference<
      'query',
      'public',
      {
        referenceTimestamp: number;
        timezoneOffsetMinutes?: number;
      },
      ConvexDashboardSalesStats
    >;
    listPatients: FunctionReference<
      'query',
      'public',
      {
        search?: string;
        isActive?: boolean;
        sortBy?: 'fullName' | 'phone' | 'gender' | 'status' | 'createdAt';
        sortOrder?: 'asc' | 'desc';
        referenceTimestamp: number;
        paginationOpts: { numItems: number; cursor: string | null };
      },
      ConvexDashboardListPatientsResult
    >;
    getStockOverviewForActiveClinic: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexDashboardStockOverview
    >;
    getTodayVisits: FunctionReference<
      'query',
      'public',
      {
        timezoneOffsetMinutes?: number;
        referenceTimestamp: number;
      },
      ConvexDashboardTodayVisit[]
    >;
  };
  branches: {
    list: FunctionReference<
      'query',
      'public',
      { clinicId?: string; includeInactive?: boolean },
      ConvexBranch[]
    >;
    listPage: FunctionReference<
      'query',
      'public',
      {
        clinicId?: string;
        includeInactive?: boolean;
        page?: number;
        limit?: number;
        search?: string;
        filter?: string;
        sortBy?: 'name' | 'phone' | 'address' | 'isActive' | 'createdAt';
        sortOrder?: 'asc' | 'desc';
        isActive?: boolean;
        isMain?: boolean;
      },
      ConvexBranchListResponse
    >;
    get: FunctionReference<
      'query',
      'public',
      { clinicId?: string; branchId: string },
      ConvexBranch
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        clinicId?: string;
        name: string;
        code: string;
        phone?: string;
        email?: string;
        address?: string;
        city?: string;
        state?: string;
        postalCode?: string;
        country?: string;
        isMain?: boolean;
        isActive?: boolean;
      },
      ConvexBranch
    >;
    update: FunctionReference<
      'mutation',
      'public',
      {
        clinicId?: string;
        branchId: string;
        name?: string;
        code?: string;
        phone?: string | null;
        email?: string | null;
        address?: string | null;
        city?: string | null;
        state?: string | null;
        postalCode?: string | null;
        country?: string | null;
        isMain?: boolean;
        isActive?: boolean;
      },
      ConvexBranch
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { clinicId?: string; branchId: string },
      { branchId: string }
    >;
  };
  clinicMembers: {
    list: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexClinicMemberRow[]
    >;
    getContext: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      {
        role: string;
        permissions: string[];
        isOwner: boolean;
        dentistId: string | null;
        commissionRate: number | null;
      }
    >;
    invite: FunctionReference<
      'mutation',
      'public',
      { email: string; roleId: string },
      { memberId: string; userId: string }
    >;
    cancelInvite: FunctionReference<
      'mutation',
      'public',
      { memberId: string },
      { memberId: string }
    >;
    updateRole: FunctionReference<
      'mutation',
      'public',
      { memberId: string; roleId: string },
      { memberId: string; roleId: string; role: string }
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { memberId: string },
      { memberId: string }
    >;
  };
  dentists: {
    list: FunctionReference<
      'query',
      'public',
      {
        page?: number;
        limit?: number;
        search?: string;
        specialization?: string;
        hasCommission?: string;
        sortBy?: 'name' | 'phone' | 'commissionRate' | 'createdAt';
        sortOrder?: 'asc' | 'desc';
        mustInclude?: string;
      },
      DentistListResponse
    >;
    summary: FunctionReference<
      'query',
      'public',
      {
        page?: number;
        limit?: number;
        search?: string;
        mustInclude?: string;
      },
      DentistSummaryListResponse
    >;
    get: FunctionReference<'query', 'public', { dentistId: string }, DentistResponse>;
    create: FunctionReference<
      'mutation',
      'public',
      {
        memberId: string;
        licenseNumber?: string | null;
        specialization?: string | null;
        phone?: string | null;
        bio?: string | null;
      },
      DentistResponse
    >;
    update: FunctionReference<
      'mutation',
      'public',
      {
        dentistId: string;
        licenseNumber?: string | null;
        specialization?: string | null;
        phone?: string | null;
        bio?: string | null;
        commissionRate?: number;
        color?: string;
      },
      ConvexDentistDto
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { dentistId: string },
      { dentistId: string }
    >;
    restore: FunctionReference<
      'mutation',
      'public',
      { dentistId: string },
      DentistResponse
    >;
    promoteMember: FunctionReference<
      'mutation',
      'public',
      { memberId: string },
      ConvexDentistDto
    >;
    eligibleMembers: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      Array<{
        memberId: string;
        userId: string;
        role: string;
        user: { id: string; name: string; email: string; image: string | null };
      }>
    >;
    getSchedule: FunctionReference<
      'query',
      'public',
      {
        dentistId: string;
        startDate?: string | null;
        endDate?: string | null;
      },
      DentistScheduleResponse
    >;
  };
  expenses: {
    list: FunctionReference<'query', 'public', Record<string, never>, Expense[]>;
    listDetailed: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      Expense[]
    >;
    listDetailedPage: FunctionReference<
      'query',
      'public',
      {
        page?: number;
        limit?: number;
        category?: 'stock_purchase' | 'other';
        search?: string;
        filter?: string;
        sortBy?: 'category' | 'totalAmount' | 'createdAt';
        sortOrder?: 'asc' | 'desc';
      },
      ExpenseListResponse
    >;
    get: FunctionReference<
      'query',
      'public',
      { expenseId: string },
      Expense
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        branchId?: string;
        category: 'stock_purchase' | 'other';
        title?: string;
        notes?: string;
        totalAmount?: number;
        items: Array<{
          stockItemId?: string;
          description?: string;
          quantity?: number;
          unitCost?: number;
          totalCost?: number;
        }>;
      },
      Expense
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { expenseId: string },
      { expenseId: string }
    >;
  };
  prescriptions: {
    list: FunctionReference<'query', 'public', Record<string, never>, string[]>;
    listDetailed: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      PrescriptionResponse[]
    >;
    listDetailedForPatient: FunctionReference<
      'query',
      'public',
      { patientId: string },
      PrescriptionResponse[]
    >;
    get: FunctionReference<
      'query',
      'public',
      { prescriptionId: string },
      PrescriptionResponse
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        patientId: string;
        dentistId?: string;
        clinicalDiagnosis?: string;
        notes?: string;
        medications: Array<{
          drugName: string;
          dosage?: string;
          route?: string;
          frequency?: string;
          duration?: string;
          specialInstructions?: string;
          sortOrder?: number;
        }>;
      },
      { prescriptionId: string }
    >;
    update: FunctionReference<
      'mutation',
      'public',
      {
        prescriptionId: string;
        clinicalDiagnosis?: string | null;
        notes?: string | null;
        medications?: Array<{
          drugName: string;
          dosage?: string | null;
          route?: string | null;
          frequency?: string | null;
          duration?: string | null;
          specialInstructions?: string | null;
          sortOrder?: number;
        }>;
      },
      { prescriptionId: string }
    >;
    issue: FunctionReference<
      'mutation',
      'public',
      { prescriptionId: string },
      { prescriptionId: string }
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { prescriptionId: string },
      { prescriptionId: string }
    >;
  };
  families: {
    list: FunctionReference<
      'query',
      'public',
      {
        page?: number;
        limit?: number;
        search?: string;
        filter?: string;
        sortBy?: 'name' | 'headPatientName' | 'memberCount';
        sortOrder?: 'asc' | 'desc';
      },
      ConvexFamilyListResponse
    >;
    get: FunctionReference<
      'query',
      'public',
      { familyId: string },
      ConvexFamilyDto
    >;
    create: FunctionReference<
      'mutation',
      'public',
      { name?: string; headPatientId?: string },
      { familyId: string }
    >;
    update: FunctionReference<
      'mutation',
      'public',
      {
        familyId: string;
        name?: string;
        headPatientId?: string | null;
      },
      { familyId: string }
    >;
    manageMembers: FunctionReference<
      'mutation',
      'public',
      {
        familyId: string;
        memberPatientIds: string[];
        headPatientId?: string | null;
      },
      { familyId: string }
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { familyId: string },
      { familyId: string }
    >;
  };
  treasury: {
    getSummary: FunctionReference<
      'query',
      'public',
      {
        startDate?: string;
        endDate?: string;
        search?: string;
        filter?: string;
        dentistSortBy?:
          | 'dentistName'
          | 'commissionRate'
          | 'visitCount'
          | 'totalEarnings';
        dentistSortOrder?: 'asc' | 'desc';
        transactionSortBy?:
          | 'createdAt'
          | 'receivedAt'
          | 'invoiceNumber'
          | 'totalAmount'
          | 'clinicShare'
          | 'dentistShare';
        transactionSortOrder?: 'asc' | 'desc';
      },
      ConvexTreasurySummary
    >;
  };
  invitations: {
    listMine: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexPendingInvitation[]
    >;
    accept: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      { memberId: string; clinicId: string }
    >;
    reject: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      { memberId: string }
    >;
  };
  roles: {
    listForClinic: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexClinicRole[]
    >;
  };
  memberPermissions: {
    getGrouped: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexGroupedPermissionsResponse
    >;
    getMember: FunctionReference<
      'query',
      'public',
      { memberId: string },
      ConvexMemberPermissionsResponse
    >;
    setMember: FunctionReference<
      'mutation',
      'public',
      { memberId: string; permissionNames: string[] },
      ConvexMemberPermissionsResponse
    >;
    resetMember: FunctionReference<
      'mutation',
      'public',
      { memberId: string },
      ConvexMemberPermissionsResponse
    >;
  };
  subscriptions: {
    getForActiveClinic: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexClinicSubscriptionInfo | null
    >;
    getForClinic: FunctionReference<
      'query',
      'public',
      { clinicId: string },
      ConvexClinicSubscriptionInfo
    >;
    getUsage: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexSubscriptionUsageResponse
    >;
    getPlans: FunctionReference<
      'query',
      'public',
      { clinicId?: string },
      {
        plans: ConvexSubscriptionPlanItem[];
        currentPlan: ConvexSubscriptionPlan | null;
      }
    >;
    changePlan: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; plan: ConvexSubscriptionPlan },
      ConvexClinicSubscriptionInfo
    >;
    cancel: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      ConvexClinicSubscriptionInfo
    >;
    restore: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      ConvexClinicSubscriptionInfo
    >;
    startTrial: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; plan: ConvexSubscriptionPlan },
      { subscriptionId: string }
    >;
    adminStartTrial: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; plan: ConvexSubscriptionPlan },
      { subscriptionId: string }
    >;
    adminActivatePlan: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        plan: ConvexSubscriptionPlan;
        periodEndsAt?: number;
        cancelAtPeriodEnd?: boolean;
        status?: 'active' | 'past_due' | 'canceled';
      },
      { subscriptionId: string }
    >;
    adminRemovePlan: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      { removedSubscriptionId: string | null }
    >;
  };
  notifications: {
    listMine: FunctionReference<
      'query',
      'public',
      { limit?: number; unreadOnly?: boolean },
      ConvexNotification[]
    >;
    getUnreadCount: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      number
    >;
    markAsRead: FunctionReference<
      'mutation',
      'public',
      { notificationId: string },
      { notificationId: string; isRead: boolean; readAt: number | null }
    >;
    markAllAsRead: FunctionReference<
      'mutation',
      'public',
      Record<string, never>,
      { updatedCount: number }
    >;
  };
  patientAllergies: {
    listForPatient: FunctionReference<
      'query',
      'public',
      { clinicId: string; patientId: string },
      ConvexPatientAllergyListResponse
    >;
    setForPatient: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; patientId: string; allergyIds: string[] },
      ConvexPatientAllergyListResponse
    >;
    unassign: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; patientId: string; allergyId: string },
      { removed: boolean }
    >;
  };
  patientAttachments: {
    listForPatient: FunctionReference<
      'query',
      'public',
      { patientId: string },
      PatientAttachment[]
    >;
    listPageForPatient: FunctionReference<
      'query',
      'public',
      { patientId: string; page?: number; limit?: number },
      PatientAttachmentListResponse
    >;
    get: FunctionReference<
      'query',
      'public',
      { attachmentId: string },
      PatientAttachment
    >;
    generateUploadUrl: FunctionReference<
      'mutation',
      'public',
      { patientId: string },
      { uploadUrl: string }
    >;
    confirmUpload: FunctionReference<
      'mutation',
      'public',
      {
        patientId: string;
        storageId: string;
        fileName: string;
        notes?: string | null;
      },
      PatientAttachment
    >;
    update: FunctionReference<
      'mutation',
      'public',
      { attachmentId: string; notes?: string | null },
      PatientAttachment
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { attachmentId: string },
      { attachmentId: string }
    >;
  };
  patients: {
    list: FunctionReference<
      'query',
      'public',
      {
        page?: number;
        limit?: number;
        search?: string;
        filter?: string;
        isActive?: boolean;
        status?: ConvexPatientDashboardStatus;
        gender?: ConvexPatientGender;
        familyId?: string;
        primaryDentistId?: string;
        sortBy?:
          | 'createdAt'
          | 'fullName'
          | 'familyName'
          | 'gender'
          | 'phone'
          | 'totalInvoiced'
          | 'totalPaid'
          | 'totalUnpaid'
          | 'availableBalance'
          | 'status'
          | 'lastVisitAt';
        sortOrder?: 'asc' | 'desc';
      },
      ConvexPatientListResponse
    >;
    getSummary: FunctionReference<
      'query',
      'public',
      { page?: number; limit?: number; search?: string },
      ConvexPatientSummaryListResponse
    >;
    get: FunctionReference<
      'query',
      'public',
      { patientId: string },
      ConvexPatient
    >;
    getDentists: FunctionReference<
      'query',
      'public',
      { patientId: string },
      ConvexPatientDentist[]
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        fullName: string;
        customId?: string;
        phone?: string;
        email?: string;
        dateOfBirth?: string;
        gender?: ConvexPatientGender;
        dentitionType?: ConvexPatientDentitionType;
        address?: string;
        city?: string;
        state?: string;
        postalCode?: string;
        country?: string;
        photoUrl?: string;
        notes?: string;
        familyId?: string;
        primaryDentistId?: string;
      },
      ConvexPatient
    >;
    update: FunctionReference<
      'mutation',
      'public',
      {
        patientId: string;
        fullName?: string;
        customId?: string | null;
        phone?: string | null;
        email?: string | null;
        dateOfBirth?: string | null;
        gender?: ConvexPatientGender | null;
        dentitionType?: ConvexPatientDentitionType;
        address?: string | null;
        city?: string | null;
        state?: string | null;
        postalCode?: string | null;
        country?: string | null;
        photoUrl?: string | null;
        notes?: string | null;
        familyId?: string | null;
        primaryDentistId?: string | null;
        isActive?: boolean;
      },
      ConvexPatient
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { patientId: string },
      { patientId: string }
    >;
    restore: FunctionReference<
      'mutation',
      'public',
      { patientId: string },
      ConvexPatient
    >;
    regenerateLink: FunctionReference<
      'mutation',
      'public',
      { patientId: string },
      { linkCode: string; linkToken: string }
    >;
  };
  exports: {
    list: FunctionReference<
      'query',
      'public',
      {
        page?: number;
        limit?: number;
        status?:
          | 'pending'
          | 'processing'
          | 'completed'
          | 'failed'
          | 'cancelled';
        entityType?: 'payments' | 'invoices' | 'expenses';
        search?: string;
        filter?: string;
      },
      ExportJobListResponse
    >;
    get: FunctionReference<
      'query',
      'public',
      { exportJobId: string },
      ExportJobResponse
    >;
    getDownloadUrl: FunctionReference<
      'query',
      'public',
      { exportJobId: string },
      ExportDownloadUrlResponse
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        entityType: 'payments' | 'invoices' | 'expenses';
        format: 'csv' | 'xlsx';
        duration:
          | 'last_day'
          | 'last_week'
          | 'last_month'
          | 'last_year'
          | 'all_time';
        branchId?: string;
      },
      ExportJobResponse
    >;
    cancel: FunctionReference<
      'mutation',
      'public',
      { exportJobId: string },
      ExportJobResponse
    >;
  };
  invoices: {
    listDetailedPage: FunctionReference<
      'query',
      'public',
      {
        clinicId: string;
        page?: number;
        limit?: number;
        patientId?: string;
        status?: ConvexInvoiceStatus;
        search?: string;
        filter?: string;
        sortBy?: ConvexInvoiceSortBy;
        sortOrder?: 'asc' | 'desc';
      },
      ConvexInvoiceListResponse
    >;
    getDetailed: FunctionReference<
      'query',
      'public',
      { clinicId: string; invoiceId: string },
      ConvexInvoiceReadModel
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        visitId?: string;
        treatmentPlanId?: string;
      },
      { invoiceId: string }
    >;
    issue: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; invoiceId: string },
      { invoiceId: string }
    >;
    cancel: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        invoiceId: string;
        cancellationReason?: string;
      },
      { invoiceId: string }
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; invoiceId: string },
      { invoiceId: string }
    >;
  };
  payments: {
    create: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        invoiceId: string;
        paidByPatientId: string;
        amount: number;
        method: 'cash' | 'card' | 'bank_transfer' | 'credit';
        notes?: string;
        paidAt?: number;
      },
      { paymentId: string }
    >;
    update: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; paymentId: string; amount: number },
      { paymentId: string }
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; paymentId: string },
      { paymentId: string }
    >;
  };
  medicines: {
    list: FunctionReference<
      'query',
      'public',
      {
        clinicId: string;
        search?: string;
        sortBy?:
          | 'createdAt'
          | 'dosage'
          | 'duration'
          | 'frequency'
          | 'name'
          | 'route'
          | 'updatedAt';
        sortOrder?: 'asc' | 'desc';
        tab?: 'single' | 'multiple';
      },
      { data: ConvexMedicine[] }
    >;
    listSuggestions: FunctionReference<
      'query',
      'public',
      { clinicId: string },
      { data: ConvexMedicationSuggestion[] }
    >;
    get: FunctionReference<
      'query',
      'public',
      { clinicId: string; medicineId: string },
      ConvexMedicine
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        drugName: string;
        dosage?: string | null;
        route?: string | null;
        frequency?: string | null;
        duration?: string | null;
        specialInstructions?: string | null;
      },
      ConvexMedicine
    >;
    update: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        medicineId: string;
        drugName?: string;
        dosage?: string | null;
        route?: string | null;
        frequency?: string | null;
        duration?: string | null;
        specialInstructions?: string | null;
      },
      ConvexMedicine
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; medicineId: string },
      { medicineId: string }
    >;
  };
  treatments: {
    list: FunctionReference<
      'query',
      'public',
      {
        clinicId?: string;
        search?: string;
        isActive?: boolean;
        sortBy?:
          | 'name'
          | 'code'
          | 'isActive'
          | 'price'
          | 'color'
          | 'sortOrder'
          | 'createdAt'
          | 'updatedAt';
        sortOrder?: 'asc' | 'desc';
      },
      ConvexTreatment[]
    >;
    listPage: FunctionReference<
      'query',
      'public',
      {
        clinicId?: string;
        page?: number;
        limit?: number;
        search?: string;
        filter?: string;
        isActive?: boolean;
        sortBy?:
          | 'name'
          | 'code'
          | 'isActive'
          | 'price'
          | 'color'
          | 'sortOrder'
          | 'createdAt'
          | 'updatedAt';
        sortOrder?: 'asc' | 'desc';
      },
      ConvexTreatmentListResponse
    >;
    summary: FunctionReference<
      'query',
      'public',
      { clinicId?: string; search?: string; isActive?: boolean },
      { data: ConvexTreatmentSummary[] }
    >;
    get: FunctionReference<
      'query',
      'public',
      { clinicId?: string; treatmentId: string },
      ConvexTreatment
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        clinicId?: string;
        name: string;
        code?: string | null;
        description?: string | null;
        price: number;
        color?: string | null;
        sortOrder?: number;
        isActive?: boolean;
      },
      ConvexTreatment & { treatmentId: string }
    >;
    update: FunctionReference<
      'mutation',
      'public',
      {
        clinicId?: string;
        treatmentId: string;
        name?: string;
        code?: string | null;
        description?: string | null;
        price?: number;
        color?: string | null;
        sortOrder?: number;
        isActive?: boolean;
      },
      ConvexTreatment & { treatmentId: string }
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { clinicId?: string; treatmentId: string },
      { treatmentId: string }
    >;
  };
  stockItems: {
    listPageForActiveClinic: FunctionReference<
      'query',
      'public',
      {
        page?: number;
        limit?: number;
        search?: string;
        filter?: string;
        branchId?: string;
        status?: ConvexStockStatus;
        excludeOutOfStock?: string;
        sortBy?:
          | 'name'
          | 'category'
          | 'sku'
          | 'vendor'
          | 'quantity'
          | 'assetValue'
          | 'createdAt'
          | 'updatedAt';
        sortOrder?: 'asc' | 'desc';
      },
      StockItemListResponse
    >;
    getForActiveClinic: FunctionReference<
      'query',
      'public',
      { stockItemId: string },
      StockItemResponse
    >;
    getBranchStocksForActiveClinic: FunctionReference<
      'query',
      'public',
      { stockItemId: string },
      BranchStockListResponse
    >;
    listCategoriesForActiveClinic: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      CategoriesResponse
    >;
    listVendorsForActiveClinic: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      VendorsResponse
    >;
    generateUploadUrlForActiveClinic: FunctionReference<
      'mutation',
      'public',
      Record<string, never>,
      { uploadUrl: string }
    >;
    createForActiveClinic: FunctionReference<
      'mutation',
      'public',
      Record<string, Value | undefined>,
      StockItemResponse
    >;
    updateForActiveClinic: FunctionReference<
      'mutation',
      'public',
      Record<string, Value | undefined> & { stockItemId: string },
      StockItemResponse
    >;
    removeForActiveClinic: FunctionReference<
      'mutation',
      'public',
      { stockItemId: string },
      { stockItemId: string }
    >;
    addBranchStockForActiveClinic: FunctionReference<
      'mutation',
      'public',
      { stockItemId: string; branchId: string; quantity: number },
      BranchStockResponse
    >;
    updateBranchStockForActiveClinic: FunctionReference<
      'mutation',
      'public',
      { stockItemId: string; branchId: string; quantity: number },
      BranchStockResponse
    >;
    bulkRestockForActiveClinic: FunctionReference<
      'mutation',
      'public',
      { branchId: string; items: Array<{ stockItemId: string; quantity: number }>; notes?: string; recordExpense?: boolean },
      BulkRestockResponse
    >;
  };
  treatmentPlans: {
    listDetailed: FunctionReference<
      'query',
      'public',
      {
        patientId?: string;
        search?: string;
        page?: number;
        limit?: number;
        sortBy?: 'createdAt' | 'title';
        sortOrder?: 'asc' | 'desc';
      },
      TreatmentPlansListResponse
    >;
    getDetailed: FunctionReference<
      'query',
      'public',
      { treatmentPlanId: string },
      TreatmentPlanResponse
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        patientId: string;
        dentistId?: string;
        title: string;
        notes?: string;
        baseVisitId?: string | null;
      },
      CreateTreatmentPlanResponse
    >;
    update: FunctionReference<
      'mutation',
      'public',
      {
        treatmentPlanId: string;
        dentistId?: string;
        title?: string | null;
        notes?: string | null;
      },
      UpdateTreatmentPlanResponse
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { treatmentPlanId: string },
      { treatmentPlanId: string }
    >;
  };
  uploads: {
    getConfig: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      UploadConfigResponse
    >;
    generateUploadUrl: FunctionReference<
      'mutation',
      'public',
      {
        category:
          | 'patient-photo'
          | 'user-avatar'
          | 'organization-logo'
          | 'stock-image';
      },
      { uploadUrl: string }
    >;
    deleteFile: FunctionReference<
      'mutation',
      'public',
      { storageId: string },
      { storageId: string }
    >;
    saveCurrentUserAvatar: FunctionReference<
      'mutation',
      'public',
      { storageId: string },
      { storageId: string | null; imageUrl: string | null }
    >;
    removeCurrentUserAvatar: FunctionReference<
      'mutation',
      'public',
      Record<string, never>,
      { storageId: string | null; imageUrl: string | null }
    >;
    saveClinicLogo: FunctionReference<
      'mutation',
      'public',
      { storageId: string },
      { storageId: string | null; logoUrl: string | null }
    >;
    removeClinicLogo: FunctionReference<
      'mutation',
      'public',
      Record<string, never>,
      { storageId: string | null; logoUrl: string | null }
    >;
    savePatientPhoto: FunctionReference<
      'mutation',
      'public',
      { patientId: string; storageId: string },
      { storageId: string | null; photoUrl: string | null }
    >;
    removePatientPhoto: FunctionReference<
      'mutation',
      'public',
      { patientId: string },
      { storageId: string | null; photoUrl: string | null }
    >;
  };
  userPreferences: {
    getMy: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexUserPreferences
    >;
    updateMy: FunctionReference<
      'mutation',
      'public',
      ConvexUserPreferencesUpdateArgs,
      ConvexUserPreferences
    >;
  };
  users: {
    getCurrentUser: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexCurrentUser | null
    >;
    listCurrentUserAuthAccounts: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexAuthAccountSummary[]
    >;
  };
  visits: {
    listDetailed: FunctionReference<
      'query',
      'public',
      {
        clinicId?: string;
        patientId?: string;
        dentistId?: string;
        status?: 'draft' | 'scheduled' | 'completed' | 'cancelled' | 'no_show';
        date?: string;
        start?: string;
        end?: string;
        excludeFinished?: boolean;
        upcomingOnly?: boolean;
        unpaidOnly?: boolean;
        invoiceStatus?: 'draft' | 'pending' | 'partial' | 'paid' | 'cancelled';
        page?: number;
        limit?: number;
        sortBy?: 'createdAt' | 'scheduledAt' | 'status';
        sortOrder?: 'asc' | 'desc';
      },
      VisitListResponse
    >;
    getDetailed: FunctionReference<
      'query',
      'public',
      { clinicId?: string; visitId: string },
      VisitResponse
    >;
    getToothHistoryByPatient: FunctionReference<
      'query',
      'public',
      { clinicId?: string; patientId: string },
      ToothHistoryResponse
    >;
    getPatientPunctuality: FunctionReference<
      'query',
      'public',
      { clinicId?: string; patientId: string },
      PatientPunctualityResponse
    >;
    create: FunctionReference<
      'mutation',
      'public',
      Record<string, Value | undefined> & {
        clinicId?: string;
        patientId: string;
        dentistId: string;
        branchId: string;
      },
      VisitResponse
    >;
    update: FunctionReference<
      'mutation',
      'public',
      Record<string, Value | undefined> & {
        clinicId?: string;
        visitId: string;
      },
      VisitResponse
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { clinicId?: string; visitId: string },
      { visitId: string }
    >;
    addToothTreatment: FunctionReference<
      'mutation',
      'public',
      {
        clinicId?: string;
        visitId: string;
        treatmentId: string;
        toothNumber: number;
        priceOverride?: number;
      },
      ToothTreatmentResponse
    >;
    updateToothTreatment: FunctionReference<
      'mutation',
      'public',
      {
        clinicId?: string;
        visitToothTreatmentId: string;
        priceOverride?: number | null;
      },
      ToothTreatmentResponse
    >;
    removeToothTreatment: FunctionReference<
      'mutation',
      'public',
      { clinicId?: string; visitToothTreatmentId: string },
      { removed: boolean }
    >;
    batchSync: FunctionReference<
      'mutation',
      'public',
      Record<string, Value | undefined> & {
        clinicId?: string;
        patientId: string;
      },
      BatchSyncResponse
    >;
  };
  waitlist: {
    submit: FunctionReference<
      'mutation',
      'public',
      {
        email: string;
        firstName?: string;
        lastName?: string;
      },
      {
        success: true;
        data: { received: true };
        timestamp: string;
      }
    >;
  };
  bugReports: {
    generateUploadUrl: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        contentType?: 'application/json' | 'application/gzip' | 'application/x-gzip';
      },
      { uploadUrl: string }
    >;
    create: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        title: string;
        description?: string | null;
        currentUrl: string;
        userAgent: string;
        recordedAt: string;
        durationMs: number;
        eventCount: number;
        storageId: string;
        replayContentType?: 'application/json' | 'application/gzip' | 'application/x-gzip';
        replaySizeBytes?: number;
        metadata?: unknown;
      },
      ConvexBugReportDetail
    >;
    get: FunctionReference<
      'query',
      'public',
      { clinicId: string; bugReportId: string },
      ConvexBugReportDetail
    >;
    getReplayUrl: FunctionReference<
      'query',
      'public',
      { bugReportId: string },
      { url: string }
    >;
    listReplayBookmarks: FunctionReference<
      'query',
      'public',
      { bugReportId: string },
      { bookmarks: ConvexReplayBookmark[] }
    >;
    createReplayBookmark: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        bugReportId: string;
        offsetMs: number;
        title: string;
        description?: string | null;
      },
      { bookmark: ConvexReplayBookmark }
    >;
    adminList: FunctionReference<
      'query',
      'public',
      {
        page?: number;
        limit?: number;
        search?: string;
        organizationId?: string;
        reportedByUserId?: string;
      },
      {
        data: Array<{
          id: string;
          organizationId: string;
          organizationName: string;
          reportedByUserId: string | null;
          reportedByName: string;
          reportedByEmail: string;
          title: string;
          currentUrl: string;
          recordedAt: string;
          durationMs: number;
          eventCount: number;
          replaySizeBytes: number;
          createdAt: string;
        }>;
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }
    >;
    adminGet: FunctionReference<
      'query',
      'public',
      { bugReportId: string },
      ConvexBugReportDetail & { organizationName: string; replayUrl: string }
    >;
  };
  savedFilters: {
    list: FunctionReference<
      'query',
      'public',
      { feature: string },
      ConvexSavedFilter[]
    >;
    get: FunctionReference<
      'query',
      'public',
      { filterId: string },
      ConvexSavedFilter
    >;
    create: FunctionReference<
      'mutation',
      'public',
      { name: string; feature: string; filterData: unknown },
      ConvexSavedFilter
    >;
    update: FunctionReference<
      'mutation',
      'public',
      { filterId: string; name?: string; filterData?: unknown },
      ConvexSavedFilter
    >;
    remove: FunctionReference<
      'mutation',
      'public',
      { filterId: string },
      { filterId: string }
    >;
  };
}

export const api = anyApi as unknown as PublicApiType;
