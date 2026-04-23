import type { Permission } from '@/@types/generated/permissions';
import type {
  ConvexClinicSelectionItem,
  ConvexCurrentUser,
  ConvexInvoiceListResponse,
  ConvexInvoicePayment,
  ConvexInvoiceReadModel,
  ConvexInvoiceStatus,
  ConvexInvoiceTreatmentPlanSummary,
  ConvexInvoiceVisitDetails,
  ConvexInvoiceVisitSummary,
  ConvexListMeta,
  ConvexSavedFilter
} from '@/lib/convex/api';

export interface LegacyDataHookOptions<TData> {
  enabled?: boolean;
  placeholderData?:
    | TData
    | ((previousData: TData | undefined) => TData | undefined);
  refetchInterval?: number | false;
  refetchOnWindowFocus?: boolean;
  refetchOnReconnect?: boolean | 'always';
  refetchOnMount?: boolean | 'always';
  staleTime?: number;
  gcTime?: number;
}

export function keepPreviousData<TData>(
  previousData: TData | undefined
): TData | undefined {
  return previousData;
}

export interface PaginatedResponse<TData> {
  data: TData[];
  meta: ConvexListMeta;
}

// Source: migrated Convex API type: account-deletion.ts

export interface OwnedClinic {
  id: string;
  name: string;
  slug: string;
}

export interface OwnedClinicsResponse {
  clinics: OwnedClinic[];
  isOwner: boolean;
}

export interface EligibleOwner {
  id: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  organizationId: string;
  organizationName: string;
  role: string;
}

export interface EligibleOwnersResponse {
  owners: EligibleOwner[];
}

export interface InitiateAccountDeletionRequest {
  newOwnerId?: string;
  confirmEmail: string;
}

export interface InitiateAccountDeletionResponse {
  success: boolean;
  message: string;
  clinicsDeleted?: boolean;
  ownershipTransferred?: boolean;
}

export type AccountDeletionQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: allergies.ts

export type DangerLevel = 'danger' | 'normal';

export type AllergySortBy =
  | 'name'
  | 'dangerLevel'
  | 'description'
  | 'createdAt';

export interface GetAllergiesQueryParams {
  dangerLevel?: DangerLevel;
  search?: string;
  filter?: string;
  sortBy?: AllergySortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface AllergyResponse {
  id: string;
  name: string;
  description: string | null;
  dangerLevel: DangerLevel;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AllergyListResponse {
  data: AllergyResponse[];
}

export interface PatientAllergyItem {
  id: string;
  allergyId: string;
  name: string;
  description: string | null;
  dangerLevel: DangerLevel;
}

export interface PatientAllergiesResponse {
  data: PatientAllergyItem[];
}

export interface CreateAllergyRequest {
  name: string;
  description?: string | null;
  dangerLevel: DangerLevel;
}

export interface UpdateAllergyRequest {
  name?: string;
  description?: string | null;
  dangerLevel?: DangerLevel;
}

export interface AssignPatientAllergiesRequest {
  allergyIds: string[];
}

export type AllergiesQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: auth.ts

export interface SessionResponse {
  data: {
    session: {
      activeOrganizationId: string | null;
    };
    user: {
      id: string;
      name: string;
      email: string;
      emailVerified: boolean;
      image?: string | null;
      createdAt?: string | number | Date | null;
      isSuperAdmin?: boolean;
      [key: string]: unknown;
    };
  } | null;
  error: unknown;
}

export type ListAccountsResponse = Awaited<
  ReturnType<typeof import('@/lib/auth-accounts').listCurrentUserAuthAccounts>
>;

export type AuthQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: branches.ts

/** Mirrors `toBranchDto` in `naab-be-convex/convex/branches.ts`. */
export interface BranchDto {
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

export interface BranchListResponse {
  data: BranchDto[];
  meta: ConvexListMeta;
}

export type BranchResponse = BranchDto;

export interface CreateBranchRequest {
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
}

export type CreateBranchResponse = BranchDto;

export interface UpdateBranchRequest {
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
}

export type UpdateBranchResponse = BranchDto;

export type BranchSortBy =
  | 'name'
  | 'phone'
  | 'address'
  | 'isActive'
  | 'createdAt';

export interface GetBranchesQueryParams {
  page?: number;
  limit?: number;
  includeInactive?: boolean;
  isActive?: boolean;
  isMain?: boolean;
  search?: string;
  filter?: string;
  sortBy?: BranchSortBy;
  sortOrder?: 'asc' | 'desc';
}

export type BranchesQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: clinics.ts

export type ClinicListResponse = ConvexClinicSelectionItem[];

/** Active org payload (cache + detail views; shape is a superset of Convex clinic fields). */
export interface ClinicResponse {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  currency?: 'ILS' | 'USD';
  branchesCount?: number;
  branches?: Array<{
    id: string;
    name: string;
    code: string;
    isMain?: boolean;
  }>;
  [key: string]: unknown;
}

export interface CreateClinicRequest {
  name: string;
  slug: string;
  logo?: string;
}

export interface CreateClinicResponse {
  clinicId: string;
}

export interface UpdateClinicRequest {
  data: {
    name?: string;
    logo?: string | null;
  };
}

export interface UpdateClinicResponse {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
}

export interface DeleteClinicRequest {
  organizationId: string;
}

export interface DeleteClinicResponse {
  success: boolean;
}

export interface SwitchClinicRequest {
  organizationId: string;
}

export interface SwitchClinicResponse {
  activeOrganization: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
  };
}

export type GetActiveClinicResponse = ClinicResponse;

export interface CreateCurrencyConversionRequest {
  targetCurrency: 'ILS' | 'USD';
  rate: string;
  note?: string;
  idempotencyKey?: string;
}

export interface CurrencyConversionBatchResponse {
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

export type GetCurrencyConversionResponse = CurrencyConversionBatchResponse;
export type GetActiveCurrencyConversionResponse =
  CurrencyConversionBatchResponse | null;

export interface CancelClinicInvitationRequest {
  invitationId: string;
}

export type CancelClinicInvitationResponse = unknown;

export type ListClinicInvitationsResponse = unknown;

export interface GetActiveClinicMemberResponse {
  id: string;
  userId: string;
  role: string;
  user: { id: string; name: string; email: string; image: string | null };
}

export type ListUserInvitationsResponse = unknown;

export interface LeaveClinicRequest {
  organizationId: string;
}

export interface LeaveClinicResponse {
  success: boolean;
  clinicId: string;
  memberId: string;
}

export interface CheckClinicSlugRequest {
  slug: string;
}

export interface CheckClinicSlugResponse {
  available: boolean;
  slug: string;
}

export interface HasClinicPermissionRequest {
  permission: string;
}

export interface HasClinicPermissionResponse {
  hasPermission: boolean;
}

export type ClinicMemberRole = 'owner' | 'admin' | 'member';

export interface GetActiveClinicMemberRoleResponse {
  role?: ClinicMemberRole;
}

export type ClinicsQueryOptions<TData> = LegacyDataHookOptions<TData>;

export interface ClinicWithOwner {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  ownerName: string | null;
  createdAt: string;
  hasAccess: boolean;
  isTrialExpired: boolean;
}

export type ClinicListWithOwnerResponse = ClinicWithOwner[];

export interface StaffMemberUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

export interface StaffMember {
  id: string;
  userId: string;
  role: string;
  createdAt: string;
  user: StaffMemberUser;
}

export interface StaffInvitation {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  organizationId: string;
  inviterId: string;
}

export interface StaffPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ListClinicStaffResponse {
  members: StaffMember[];
  invitations: StaffInvitation[];
  meta?: StaffPaginationMeta;
}

export type StaffSortBy =
  | 'commissionRate'
  | 'createdAt'
  | 'email'
  | 'name'
  | 'role';
export type SortOrder = 'asc' | 'desc';

export interface ListClinicStaffParams {
  search?: string;
  filter?: string;
  role?: string;
  page?: number;
  limit?: number;
  sortBy?: StaffSortBy;
  sortOrder?: SortOrder;
}

export interface InviteByCodeRequest {
  invitationCode: string;
  role: string;
  organizationId: string;
  teamId?: string;
}

export interface InviteByCodeResponse {
  id: string;
  email: string;
  organizationId: string;
  role: string;
  status: string;
  expiresAt: string;
}

export interface EligibleOwner {
  id: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
}

export interface EligibleOwnersResponse {
  owners: EligibleOwner[];
}

export interface TransferClinicOwnershipRequest {
  newOwnerId: string;
  password: string;
}

export interface TransferClinicOwnershipResponse {
  success: true;
  message: string;
}

// Source: migrated Convex API type: clinic-setup.ts
export type ClinicSetupMembershipStatus = 'pending' | 'active';

export interface ClinicSetupSelectionItem {
  id: string;
  memberId: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
  status: ClinicSetupMembershipStatus;
  isActive: boolean;
}

export interface ActiveClinicSetupItem {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
}

export interface CreateClinicSetupRequest {
  name: string;
  slug: string;
  logo?: string;
}

export interface CreateClinicSetupResponse {
  clinicId: string;
}

export interface SetActiveClinicSetupRequest {
  clinicId: string;
}

export interface SetActiveClinicSetupResponse {
  clinicId: string;
}

// Source: migrated Convex API type: dashboard.ts

/**
 * Normalized KPI stats for the dentist dashboard. Monetary fields stay as
 * decimal strings for compatibility with
 * existing dashboard cache-utils.
 */
export interface DashboardStatsResponse {
  revenue: {
    total: string;
    paymentsCount: number;
  };
  outstandingInvoices: {
    total: string;
    count: number;
  };
  myPatients: {
    count: number;
  };
}

export interface PopularTreatmentsResponse {
  data: Array<{ title: string; count: number }>;
}

export type PopularTreatmentItem = PopularTreatmentsResponse['data'][number];

export interface VisitorStatsResponse {
  data: Array<{
    date: string;
    visitors: number;
    returning: number;
  }>;
}

export type DailyVisitorStat = VisitorStatsResponse['data'][number];

/** Cash-flow chart payload (decimal strings for chart + legacy cache-utils). */
export interface CashFlowResponse {
  data: Array<{
    periodStart: string;
    periodEnd: string;
    label: string;
    amount: string;
    expense: string;
  }>;
  total: string;
  totalExpense: string;
}

export type CashFlowDataPoint = CashFlowResponse['data'][number];

export type CashFlowPeriod = 'weekly' | 'monthly';

export interface SalesStatsResponse {
  totalSales: string;
  totalPayments: number;
  totalUnpaid: string;
  period: { start: string; end: string };
}

export type SalesStatItem = SalesStatsResponse;

export interface DashboardStockOverviewCounts {
  total: number;
  available: number;
  lowStock: number;
  outOfStock: number;
}

export type DashboardStockStatus = 'low_stock' | 'out_of_stock';

export interface DashboardStockOverviewCriticalItem {
  stockItemId: string;
  stockItemName: string;
  branchId: string;
  branchName: string;
  quantity: number;
  assetValue: string;
  status: DashboardStockStatus;
}

export interface DashboardStockOverviewBranch {
  id: string;
  name: string;
  code: string;
  address: string | null;
}

export interface DashboardStockOverviewResponse {
  counts: DashboardStockOverviewCounts;
  criticalItems: DashboardStockOverviewCriticalItem[];
  branches: DashboardStockOverviewBranch[];
}

export interface DashboardInitResponse {
  stats: DashboardStatsResponse;
  cashFlow: CashFlowResponse;
  popularTreatments: PopularTreatmentsResponse;
}

export type DashboardQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: dentists.ts

/** Mirrors `buildDentistDto` in `naab-be-convex/convex/dentists.ts`. */
export interface DentistDto {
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

export interface DentistSummaryDto {
  id: string;
  memberId: string;
  userId: string;
  specialization: string | null;
  color: string;
  user: {
    id: string;
    name: string;
    image: string | null;
  };
}

export interface DentistListResponse {
  data: DentistDto[];
  meta: ConvexListMeta;
}

export interface DentistSummaryListResponse {
  data: DentistSummaryDto[];
  meta: ConvexListMeta;
}

export type DentistResponse = DentistDto;
export type DentistScheduleResponse = Record<string, unknown>;

export interface CreateDentistRequest {
  memberId: string;
  licenseNumber?: string | null;
  specialization?: string | null;
  phone?: string | null;
  bio?: string | null;
}

export type CreateDentistResponse = DentistDto;
export interface UpdateDentistRequest {
  licenseNumber?: string | null;
  specialization?: string | null;
  phone?: string | null;
  bio?: string | null;
  commissionRate?: number;
  color?: string;
}

export type UpdateDentistResponse = DentistDto;
export type RestoreDentistResponse = DentistResponse;

export interface GetDentistsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  specialization?: string;
  hasCommission?: string;
  sortBy?: 'name' | 'phone' | 'commissionRate' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  mustInclude?: string;
}

export interface GetDentistsSummaryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  mustInclude?: string;
}

export interface GetDentistScheduleQueryParams {
  startDate?: string | null;
  endDate?: string | null;
}

export type DentistsQueryOptions<TData> = LegacyDataHookOptions<TData>;

/** Rows from `dentists.eligibleMembers` in Convex. */
export interface EligibleMemberRow {
  memberId: string;
  userId: string;
  role: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
}

export type EligibleMembersResponse = EligibleMemberRow[];

export interface PromoteMemberRequest {
  memberId: string;
}
export type PromoteMemberResponse = DentistDto;

// Source: migrated Convex API type: expenses.ts

export type ExpenseCategory = 'stock_purchase' | 'other';

export interface ExpenseItem {
  id: string;
  expenseId: string;
  stockItemId: string;
  stockItemName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  organizationId: string;
  branchId?: string | null;
  branchName?: string;
  category: ExpenseCategory;
  totalAmount: string;
  notes?: string | null;
  items?: ExpenseItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseListResponse {
  data: Expense[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export type ExpenseSortBy = 'category' | 'totalAmount' | 'createdAt';

export interface ExpenseQueryParams {
  page?: number;
  limit?: number;
  category?: ExpenseCategory;
  branchId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  filter?: string;
  sortBy?: ExpenseSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateExpenseRequest {
  branchId?: string;
  category?: ExpenseCategory;
  totalAmount: number;
  notes?: string;
  items?: Array<{
    stockItemId: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export type ExpenseQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: invitations.ts
export interface PendingInvitationClinic {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
}

export interface PendingInvitationInviter {
  id: string;
  name: string | null;
  email: string | null;
}

export interface PendingInvitationItem {
  memberId: string;
  clinic: PendingInvitationClinic;
  role: string | null;
  invitedAt: number;
  invitedBy: PendingInvitationInviter | null;
}

export interface AcceptInvitationRequest {
  clinicId: string;
}

export interface AcceptInvitationResponse {
  memberId: string;
  clinicId: string;
}

export interface RejectInvitationRequest {
  clinicId: string;
}

export interface RejectInvitationResponse {
  memberId: string;
}

// Source: migrated Convex API type: invoices.ts

export interface InvoicePersonSummary {
  id: string;
  fullName: string;
  address?: string | null;
}

type InvoiceCore = Omit<
  ConvexInvoiceReadModel,
  | 'billingPatient'
  | 'patient'
  | 'payments'
  | 'totalDurationMinutes'
  | 'treatmentPlan'
  | 'treatments'
  | 'visit'
  | 'visitDetails'
  | 'visits'
>;

export interface InvoiceListItem extends InvoiceCore {
  dueDate?: null | string;
  refundedAmount?: number | string;
  billingPatient?: InvoicePersonSummary | null;
  patient?: InvoicePersonSummary | null;
  payments?: InvoicePayment[];
  totalDurationMinutes?: number;
  treatmentPlan?: ConvexInvoiceTreatmentPlanSummary | null;
  treatments?: ConvexInvoiceReadModel['treatments'];
  visit?: ConvexInvoiceVisitSummary | null;
  visitDetails?: ConvexInvoiceVisitDetails | null;
  visits?: ConvexInvoiceVisitSummary[];
}

export interface InvoiceResponse extends InvoiceCore {
  dueDate?: null | string;
  refundedAmount?: number | string;
  billingPatient?: InvoicePersonSummary | null;
  patient?: InvoicePersonSummary | null;
  payments?: InvoicePayment[];
  totalDurationMinutes?: number;
  treatmentPlan?: ConvexInvoiceTreatmentPlanSummary | null;
  treatments?: ConvexInvoiceReadModel['treatments'];
  visit?: ConvexInvoiceVisitSummary | null;
  visitDetails?: ConvexInvoiceVisitDetails | null;
  visits?: ConvexInvoiceVisitSummary[];
}

export interface InvoiceListResponse {
  data: InvoiceListItem[];
  meta: ConvexInvoiceListResponse['meta'];
}

export type InvoiceStatus = ConvexInvoiceStatus;

export type InvoicePayment = ConvexInvoicePayment;

export type InvoicePatient = NonNullable<InvoiceResponse['patient']>;

export interface InvoiceProcedure {
  id: string;
  name: string;
  cost: number;
  dentistId?: string | null;
}

export interface CreateInvoiceRequest {
  visitId?: string;
  treatmentPlanId?: string;
  [key: string]: unknown;
}

export type CreateInvoiceResponse = InvoiceResponse;

export interface UpdateInvoiceRequest {
  status?: InvoiceStatus;
  cancellationReason?: string;
  [key: string]: unknown;
}

export type UpdateInvoiceResponse = InvoiceResponse;

export type IssueInvoiceResponse = InvoiceResponse;

export type CancelInvoiceResponse = InvoiceResponse & {
  refundedAmount: number;
};

export interface AddInvoicePaymentRequest {
  amount: number | string;
  paymentMethod?: 'bank_transfer' | 'cash' | 'credit' | 'credit_card' | null;
  notes?: string;
  paidByPatientId?: string;
  receivedAt?: string;
  [key: string]: unknown;
}

export type AddInvoicePaymentResponse = InvoicePayment;

export interface UpdateInvoicePaymentRequest {
  amount: number | string;
}

export type UpdateInvoicePaymentResponse = AddInvoicePaymentResponse;

export type InvoiceSortBy =
  | 'createdAt'
  | 'invoiceNumber'
  | 'totalAmount'
  | 'balance'
  | 'status'
  | 'patientName'
  | 'address'
  | 'dentistName';

export type GetInvoicesQueryParams = Omit<
  {
    filter?: string;
    include?: string;
    limit?: number;
    page?: number;
    patientId?: string;
    search?: string;
    sortBy?: InvoiceSortBy;
    sortOrder?: 'asc' | 'desc';
    status?: InvoiceStatus;
  },
  never
> & {
  sortBy?: InvoiceSortBy;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  filter?: string;
};

export type InvoicesQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: patient-attachments.ts

export interface PatientAttachment {
  id: string;
  patientId: string;
  organizationId: string;
  key: string;
  filename: string;
  contentType: string;
  size: number;
  thumbnailKey: string | null;
  notes: string | null;
  url: string | null;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PatientAttachmentListResponse {
  data: PatientAttachment[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export type PatientAttachmentResponse = PatientAttachment;

export interface CreatePatientAttachmentRequest {
  patientId: string;
  storageId: string;
  filename: string;
  contentType: string;
  size: number;
  notes?: string | null;
}

export type CreatePatientAttachmentResponse = PatientAttachment;

export interface UpdatePatientAttachmentRequest {
  notes?: string | null;
}

export type UpdatePatientAttachmentResponse = PatientAttachment;

export interface GetPatientAttachmentsQueryParams {
  patientId: string;
  page?: number;
  limit?: number;
}

export interface BulkDeletePatientAttachmentsRequest {
  patientId: string;
  attachmentIds: string[];
}

export interface BulkDeletePatientAttachmentsResponse {
  deletedCount: number;
}

export type PatientAttachmentsQueryOptions<TData> =
  LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: patients.ts

export type DentitionType = 'adult' | 'child';

export type PatientDashboardStatus =
  | 'active'
  | 'followUp'
  | 'completed'
  | 'inactive';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PatientFamilySummary {
  id: string;
  name: string | null;
}

export interface PatientAllergyResponse {
  id: string;
  allergyId: string;
  name: string;
  description: string | null;
  dangerLevel: 'danger' | 'normal';
}

export interface PatientResponse {
  id: string;
  customId: string | null;
  fullName: string;
  phone: string | null;
  email: string | null;
  dateOfBirth: string | null;
  age: number | null;
  gender: 'male' | 'female' | 'other' | null;
  dentitionType: DentitionType;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  photoUrl: string | null;
  notes: string | null;
  familyId: string | null;
  family: PatientFamilySummary | null;
  primaryDentistId: string | null;
  userId: string | null;
  organizationId: string;
  linkCode: string;
  linkToken: string;
  isActive: boolean;
  status: PatientDashboardStatus;
  balance: number;
  totalInvoiced: number;
  totalPaid: number;
  totalUnpaid: number;
  availableBalance: number;
  visitCount: number;
  lastVisitAt: string | null;
  allergies: PatientAllergyResponse[];
  hasDangerAllergy: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PatientListResponse {
  data: PatientResponse[];
  meta: PaginationMeta;
}

export interface PatientSummaryItem {
  id: string;
  customId: string | null;
  fullName: string;
  photoUrl: string | null;
}

export interface PatientSummaryListResponse {
  data: PatientSummaryItem[];
  meta: PaginationMeta;
}

export interface PatientDentistResponse {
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

export type PatientDentistsResponse = PatientDentistResponse[];

export interface CreatePatientRequest {
  fullName: string;
  customId?: string;
  phone?: string;
  email?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  dentitionType?: DentitionType;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  photoUrl?: string;
  notes?: string;
  familyId?: string;
  primaryDentistId?: string;
}

export type CreatePatientResponse = PatientResponse;

export interface UpdatePatientRequest {
  fullName?: string;
  customId?: string | null;
  phone?: string | null;
  email?: string | null;
  dateOfBirth?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  dentitionType?: DentitionType;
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
}

export type UpdatePatientResponse = PatientResponse;
export type RestorePatientResponse = PatientResponse;

export type PatientSortBy =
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

export interface GetPatientsQueryParams {
  page?: number;
  limit?: number;
  isActive?: boolean;
  status?: PatientDashboardStatus;
  gender?: 'male' | 'female' | 'other';
  familyId?: string;
  mustInclude?: string;
  visitedByDentistId?: string;
  search?: string;
  filter?: string;
  sortBy?: PatientSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface GetPatientsSummaryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type PatientsQueryOptions<TData> = LegacyDataHookOptions<TData>;

export interface GetToothHistoryQueryParams {
  toothNumber?: number;
}

export interface RegenerateLinkResponse {
  linkCode: string;
  linkToken: string;
}

// Source: migrated Convex API type: permissions.ts

export interface MyPermissionsResponse {
  isOwner: boolean;
  role: string;
  permissions: Permission[];
  dentistId: string | null;
  commissionRate: number;
}

export interface PermissionItem {
  id: string;
  name: string;
  description: string | null;
  resource: string;
  action: string;
  createdAt: string;
}

export interface PermissionGroup {
  resource: string;
  permissions: PermissionItem[];
}

export interface GroupedPermissionsResponse {
  groups: PermissionGroup[];
}

export interface MemberPermissionsResponse {
  memberId: string;
  role: string;
  hasCustomPermissions: boolean;
  permissions: Permission[];
  rolePermissions: Permission[];
}

export interface SetMemberPermissionsRequest {
  permissionIds: string[];
}

export type PermissionsQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: prescriptions.ts

export interface GetPrescriptionsFilters {
  patientId: string;
}

export type PrescriptionStatus = 'active' | 'cancelled' | 'completed';

export interface PrescriptionMedicationResponse {
  id: string;
  medicineId: string;
  drugName: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionResponse {
  id: string;
  patientId: string;
  dentistId: string;
  organizationId: string;
  clinicalDiagnosis: string | null;
  status: PrescriptionStatus;
  notes: string | null;
  dentistName: string;
  medications: PrescriptionMedicationResponse[];
  medicationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionListResponse {
  data: PrescriptionResponse[];
}

export interface CreatePrescriptionMedicationInput {
  drugName: string;
  dosage?: string | null;
  route?: string | null;
  frequency?: string | null;
  duration?: string | null;
  specialInstructions?: string | null;
  sortOrder?: number;
}

export interface CreatePrescriptionRequest {
  patientId: string;
  clinicalDiagnosis?: string | null;
  notes?: string | null;
  medications: CreatePrescriptionMedicationInput[];
}

export interface UpdatePrescriptionRequest {
  clinicalDiagnosis?: string | null;
  notes?: string | null;
  medications?: CreatePrescriptionMedicationInput[];
}

export type MedicationInput = CreatePrescriptionMedicationInput;

export type PrescriptionsQueryOptions<TData> = LegacyDataHookOptions<TData>;

export interface DeletePrescriptionResponse {
  success: true;
}

// Source: migrated Convex API type: saved-filters.ts

export type SavedFilterResponse = ConvexSavedFilter;

export interface CreateSavedFilterRequest {
  name: string;
  feature: string;
  filterData: Record<string, unknown>;
}

export interface UpdateSavedFilterRequest {
  name?: string;
  filterData?: Record<string, unknown>;
}

export interface GetSavedFiltersParams {
  feature: string;
}

export type SavedFiltersQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: stock.ts

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export type StockSortBy =
  | 'name'
  | 'category'
  | 'sku'
  | 'vendor'
  | 'quantity'
  | 'assetValue'
  | 'createdAt'
  | 'updatedAt';

export interface GetStockItemsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  filter?: string;
  branchId?: string;
  status?: StockStatus;
  excludeOutOfStock?: string;
  sortBy?: StockSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface StockItemListItem {
  id: string;
  organizationId: string;
  name: string;
  sku: string | null;
  category: string | null;
  vendor: string | null;
  quantity: number;
  totalQuantity: number;
  lowStockThreshold: number;
  status: StockStatus;
  assetValue: string;
  imageStorageId: string | null;
  imageUrl: string | null;
  description: string | null;
  tags: string[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface BranchStockResponse {
  id: string;
  stockItemId: string;
  branchId: string;
  branchName: string;
  quantity: number;
  status: StockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StockItemResponse extends StockItemListItem {
  unit: string | null;
  isActive: boolean;
  branchStocks: BranchStockResponse[];
}

export type StockItemListResponse = PaginatedResponse<StockItemListItem>;

export interface BranchStockListResponse {
  data: BranchStockResponse[];
}

export interface CreateStockItemRequest {
  name: string;
  sku?: string | null;
  unit?: string | null;
  category?: string | null;
  vendor?: string | null;
  description?: string | null;
  imageStorageId?: string | null;
  imageUrl?: string | null;
  tags?: string[] | null;
  isActive?: boolean;
  lowStockThreshold?: number;
  assetValue?: number;
  branchStocks?: Array<{
    branchId: string;
    quantity: number;
  }>;
}

export type CreateStockItemResponse = StockItemResponse;

export interface UpdateStockItemRequest {
  name?: string;
  sku?: string | null;
  unit?: string | null;
  category?: string | null;
  vendor?: string | null;
  description?: string | null;
  imageStorageId?: string | null;
  imageUrl?: string | null;
  tags?: string[] | null;
  isActive?: boolean;
  lowStockThreshold?: number;
  assetValue?: number;
}

export type UpdateStockItemResponse = StockItemResponse;

export interface AddBranchStockRequest {
  branchId: string;
  quantity: number;
}

export type AddBranchStockResponse = BranchStockResponse;

export interface UpdateBranchStockRequest {
  quantity: number;
}

export type UpdateBranchStockResponse = BranchStockResponse;

export type CategoriesResponse = string[];
export type VendorsResponse = string[];

export type StockQueryOptions<TData> = LegacyDataHookOptions<TData>;

export interface BulkRestockItem {
  stockItemId: string;
  quantity: number;
}

export interface BulkRestockRequest {
  branchId: string;
  items: BulkRestockItem[];
  notes?: string;
  recordExpense?: boolean;
}

export interface BulkRestockResponse {
  success: boolean;
  updatedCount: number;
  branchId: string;
  expenseId?: string;
}

// Source: migrated Convex API type: subscriptions.ts

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'unpaid'
  | 'paused'
  | 'none';

export type SubscriptionPlan = 'starter' | 'professional' | 'enterprise';

export type ConvexSubscriptionPlan = 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';

export interface SubscriptionUsageDetail {
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  percentUsed: number;
}

export interface SubscriptionUsageResponse {
  branches: SubscriptionUsageDetail;
  dentists: SubscriptionUsageDetail;
  patients: SubscriptionUsageDetail;
  visits: SubscriptionUsageDetail;
  teamMembers: SubscriptionUsageDetail;
}

export interface SubscriptionInfoResponse {
  clinicId: string;
  plan: ConvexSubscriptionPlan;
  status: SubscriptionStatus;
  limits: {
    maxBranches: number;
    maxDentists: number;
    maxPatients: number;
    maxVisits: number;
    maxStorageMb: number;
    maxTeamMembers: number;
  };
  usage: {
    branches: number;
    dentists: number;
    patients: number;
    visits: number;
    storageMb: number;
    teamMembers: number;
  };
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

export interface SubscriptionPlanItem {
  id: ConvexSubscriptionPlan;
  name: string;
  trialDays: number;
  limits: SubscriptionInfoResponse['limits'];
}

export interface SubscriptionPlansResponse {
  plans: SubscriptionPlanItem[];
  currentPlan: ConvexSubscriptionPlan | null;
}

export interface ChangeSubscriptionPlanRequest {
  clinicId: string;
  plan: SubscriptionPlan;
}

export type ChangeSubscriptionPlanResponse = SubscriptionInfoResponse;

export interface CancelSubscriptionRequest {
  clinicId: string;
}

export type CancelSubscriptionResponse = SubscriptionInfoResponse;

export interface RestoreSubscriptionRequest {
  clinicId: string;
}

export type RestoreSubscriptionResponse = SubscriptionInfoResponse;

export type SubscriptionsQueryOptions<TData> = LegacyDataHookOptions<TData>;

export type PlanItem = SubscriptionPlansResponse['plans'][number];

export type PlanLimits = PlanItem['limits'];

export type LimitType =
  | 'branches'
  | 'dentists'
  | 'patients'
  | 'visits'
  | 'teamMembers'
  | 'storage';

// Source: migrated Convex API type: super-admin.ts

export interface SuperAdminBugReportsListResponse {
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
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type SuperAdminBugReportListItem =
  SuperAdminBugReportsListResponse['data'][number];

export interface GetSuperAdminBugReportsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  organizationId?: string;
  reportedByUserId?: string;
}

export type SuperAdminBugReportDetailResponse = Record<string, unknown>;

export type SuperAdminQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: treasury.ts

export type DentistSortBy =
  | 'dentistName'
  | 'commissionRate'
  | 'visitCount'
  | 'totalEarnings';

export type TransactionSortBy =
  | 'createdAt'
  | 'receivedAt'
  | 'invoiceNumber'
  | 'totalAmount'
  | 'clinicShare'
  | 'dentistShare';

export interface TreasuryQueryParams {
  startDate?: string;
  endDate?: string;
  search?: string;
  filter?: string;
  dentistSortBy?: DentistSortBy;
  dentistSortOrder?: 'asc' | 'desc';
  transactionSortBy?: TransactionSortBy;
  transactionSortOrder?: 'asc' | 'desc';
}

export interface TreasuryBalanceResponse {
  totalRevenue: string;
  clinicRevenue: string;
  dentistPayouts: string;
  totalExpenses: string;
  netClinicRevenue: string;
  period: {
    start: string;
    end: string;
  } | null;
}

export interface DentistEarning {
  dentistId: string;
  dentistName: string;
  commissionRate: number;
  totalEarnings: string;
  procedureCount: number;
}

export interface RecentTransaction {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  patientName: string;
  totalAmount: string;
  clinicShare: string;
  dentistShare: string;
  receivedAt: string;
}

export interface TreasurySummaryResponse {
  totalRevenue: string;
  clinicRevenue: string;
  dentistPayouts: string;
  totalExpenses: string;
  netClinicRevenue: string;
  byDentist: DentistEarning[];
  recentTransactions: RecentTransaction[];
}

export type TreasuryQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: treatment-plans.ts

export interface VisitSummaryForTreatmentPlan {
  id: string;
  dentistId: string;
  branchId: string;
  title: string | null;
  status: VisitStatus;
  scheduledAt?: string;
  startTime?: string | null;
  endTime?: string | null;
  totalPrice: string;
  dentistName?: string | null;
  commissionRate?: number | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TreatmentPlanInvoiceSnapshot {
  id: string;
  invoiceNumber: string;
  totalAmount: string;
  paidAmount: string;
  balance: string;
  status: 'draft' | 'pending' | 'partial' | 'paid' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

/** Mirrors `buildTreatmentPlanReadModel` in `naab-be-convex/convex/model/readModels.ts`. */
export interface TreatmentPlanResponse {
  id: string;
  patientId: string;
  organizationId: string;
  title: string;
  invoice: TreatmentPlanInvoiceSnapshot | null;
  visits: VisitSummaryForTreatmentPlan[];
  createdAt: string;
  updatedAt: string;
}

export interface TreatmentPlansListResponse {
  data: TreatmentPlanResponse[];
  meta: ConvexListMeta;
}

export type TreatmentPlanListItem = TreatmentPlanResponse;

export interface CreateTreatmentPlanRequest {
  patientId: string;
  title: string;
  notes?: string | null;
  dentistId?: string;
  baseVisitId?: string | null;
}

export type CreateTreatmentPlanResponse = TreatmentPlanResponse;
export interface UpdateTreatmentPlanRequest {
  title?: string | null;
  notes?: string | null;
  dentistId?: string;
}
export type UpdateTreatmentPlanResponse = TreatmentPlanResponse;

export type TreatmentPlanSortBy = 'createdAt' | 'title';

export interface GetTreatmentPlansQueryParams {
  patientId?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: TreatmentPlanSortBy;
  sortOrder?: 'asc' | 'desc';
}

export type TreatmentPlansQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: treatments.ts

/** Mirrors `toTreatmentDto` in `naab-be-convex/convex/treatments.ts`. */
export interface TreatmentDto {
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

export interface TreatmentSummaryDto {
  id: string;
  name: string;
  code: string | null;
  color: string;
  price: string;
  isActive: boolean;
  sortOrder: number;
}

export interface TreatmentListResponse {
  data: TreatmentDto[];
  meta: ConvexListMeta;
}

export interface TreatmentSummaryListResponse {
  data: TreatmentSummaryDto[];
}
export type TreatmentResponse = TreatmentDto;
export type CreateTreatmentResponse = TreatmentDto & { treatmentId?: string };
export type UpdateTreatmentResponse = TreatmentDto & { treatmentId?: string };

export type TreatmentSortBy =
  | 'name'
  | 'code'
  | 'isActive'
  | 'price'
  | 'color'
  | 'sortOrder'
  | 'createdAt'
  | 'updatedAt';

export interface GetTreatmentsQueryParams {
  page?: number;
  limit?: number;
  isActive?: boolean;
  search?: string;
  filter?: string;
  sortBy?: TreatmentSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface GetTreatmentsSummaryQueryParams {
  search?: string;
  isActive?: boolean | 'true' | 'false';
}

export interface CreateTreatmentRequest {
  name: string;
  code?: string | null;
  description?: string | null;
  price: number | string;
  color?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export interface UpdateTreatmentRequest {
  name?: string;
  code?: string | null;
  description?: string | null;
  price?: number | string;
  color?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export type TreatmentsQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: uploads.ts
export interface UploadConfigResponse {
  enabled: boolean;
  maxFileSize: number;
  maxImageSize: number;
  allowedImageTypes: string[];
  imageSizes: Record<string, { width: number; height: number }>;
}

export type UploadCategory =
  | 'patient-photo'
  | 'user-avatar'
  | 'organization-logo'
  | 'stock-image';

export type ImageSize = 'thumbnail' | 'small' | 'medium' | 'large';

export interface UploadImageInput {
  category: UploadCategory;
  entityId?: string;
  generateSizes?: ImageSize[];
}

export interface UploadImageResponse {
  key: string;
  size: number;
  contentType: string;
  sizes?: Record<ImageSize, string>;
}

export interface PresignedUploadInput {
  category: UploadCategory;
  fileName: string;
  contentType: string;
  entityId?: string;
}

export interface PresignedUploadResult {
  uploadUrl: string;
}

export interface DeleteFileInput {
  storageId: string;
}

// Source: migrated Convex API type: users.ts

export interface AccountInfoResponse {
  user: {
    id: string;
    name?: string;
    email?: string;
    image?: string;
    emailVerified: boolean;
  };
  data: Record<string, unknown>;
}

export interface UpdateUserRequest {
  name?: string;
  image?: string | null;
}

export type UpdateUserResponse = ConvexCurrentUser;

export interface DeleteUserRequest {
  password?: string;
}
export interface DeleteUserResponse {
  success: boolean;
}

export interface ChangeEmailRequest {
  newEmail: string;
  callbackURL?: string;
}
export interface ChangeEmailResponse {
  success: boolean;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
export interface ChangePasswordResponse {
  success: boolean;
}

export interface SendVerificationEmailRequest {
  callbackURL?: string;
}
export interface SendVerificationEmailResponse {
  success: boolean;
}

export interface RequestPasswordResetRequest {
  email: string;
  redirectTo?: string;
}
export interface RequestPasswordResetResponse {
  success: boolean;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}
export interface ResetPasswordResponse {
  success: boolean;
}

export type UsersQueryOptions<TData> = LegacyDataHookOptions<TData>;

// Source: migrated Convex API type: visits.ts

export type VisitStatus =
  | 'draft'
  | 'scheduled'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'late';

export type VisitWriteStatus = Exclude<VisitStatus, 'no_show' | 'late'>;

export interface ToothTreatmentResponse {
  id: string;
  visitId: string;
  toothNumber: number;
  treatmentId: string;
  treatmentName: string;
  treatmentColor: string;
  treatmentCode?: string | null;
  catalogPrice: number;
  priceOverride?: number | null;
  effectivePrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface VisitStockItemResponse {
  id: string;
  visitId: string;
  stockItemId: string;
  stockItemName: string;
  stockItemImageUrl?: string | null;
  quantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface VisitResponse {
  id: string;
  patientId: string;
  dentistId: string;
  branchId: string;
  treatmentPlanId?: string | null;
  organizationId: string;
  title?: string | null;
  notes?: string | null;
  treatmentPriceOverrides: Record<string, number>;
  status: VisitStatus;
  scheduledAt?: string | null;
  endTime?: string | null;
  checkedInAt?: string | null;
  completedAt?: string | null;
  patientArrivedAt?: string | null;
  lateByMinutes?: number | null;
  cancellationReason?: string | null;
  totalPrice: number;
  dentistName?: string | null;
  toothTreatments: ToothTreatmentResponse[];
  stockItems: VisitStockItemResponse[];
  invoiceId?: string | null;
  invoiceStatus?: InvoiceStatus | null;
  /** Payments allocated to this visitâ€™s invoice; absent or null when there is no invoice. */
  invoicePaidAmount?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface VisitListResponse {
  data: VisitResponse[];
  meta: PaginationMeta;
}

export interface ToothHistoryItem {
  id: string;
  toothNumber: number;
  treatmentId: string;
  treatmentName: string;
  treatmentColor: string;
  treatmentCode?: string | null;
  effectivePrice: number;
  visitId: string;
  visitTitle?: string | null;
  visitStatus: string;
  visitDate?: string | null;
  dentistName?: string | null;
}

export interface ToothHistoryResponse {
  data: ToothHistoryItem[];
}

export interface PatientPunctualitySummary {
  totalVisits?: number;
  checkedInVisits?: number;
  onTimeVisits?: number;
  lateVisits?: number;
  noShowVisits?: number;
  averageLateMinutes?: number | null;
}

export interface PatientPunctualityResponse extends PatientPunctualitySummary {
  data?: PatientPunctualitySummary;
}

export interface CreateVisitRequest {
  patientId: string;
  dentistId: string;
  branchId: string;
  treatmentPlanId?: string | null;
  title?: string | null;
  notes?: string | null;
  treatmentPriceOverrides?: Record<string, number>;
  scheduledAt?: string | null;
  endTime?: string | null;
}

export interface UpdateVisitRequest {
  title?: string | null;
  notes?: string | null;
  treatmentPriceOverrides?: Record<string, number>;
  status?: VisitWriteStatus;
  scheduledAt?: string | null;
  endTime?: string | null;
  dentistId?: string;
  branchId?: string;
  cancellationReason?: string | null;
  patientArrivedAt?: string | null;
}

export interface AddToothTreatmentRequest {
  toothNumber: number;
  treatmentId: string;
  priceOverride?: number | null;
}

export interface UpdateToothTreatmentRequest {
  priceOverride?: number | null;
}

export interface VisitListFilters {
  patientId?: string;
  dentistId?: string;
  status?: VisitStatus;
  date?: string;
  start?: string;
  end?: string;
  excludeFinished?: boolean;
  upcomingOnly?: boolean;
  unpaidOnly?: boolean;
  invoiceStatus?: InvoiceStatus;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'scheduledAt' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export type GetVisitsQueryParams = VisitListFilters;

export interface SyncVisitInvoicesRequest {
  patientId: string;
}

export interface SyncVisitInvoicesResponse {
  data: VisitResponse[];
}

export interface BatchSyncOperations {
  createVisits?: CreateVisitRequest[];
  updateVisits?: { visitId: string; body: UpdateVisitRequest }[];
  deleteVisitIds?: string[];
  addTreatments?: { visitId: string; body: AddToothTreatmentRequest }[];
  removeTreatmentIds?: string[];
  updateTreatments?: {
    toothTreatmentId: string;
    priceOverride: number | null;
  }[];
  addStockItems?: { visitId: string; stockItemId: string; quantity: number }[];
  removeStockItemIds?: string[];
  updateStockItems?: { id: string; quantity: number }[];
}

export interface BatchSyncRequest {
  patientId: string;
  operations: BatchSyncOperations;
  syncInvoices?: boolean;
  preAppliedPatientPriceDelta?: number;
}

export interface BatchSyncResponse {
  data: VisitResponse[];
  createdVisitIds: string[];
}

export type VisitsQueryOptions<TData> = LegacyDataHookOptions<TData>;
