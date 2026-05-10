import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import {
  toBranchCollectionRequestArgs,
  toBranchListRequestArgs
} from '@/lib/convex/data/branches/queries';
import type {
  BranchCollectionResponse,
  BranchListResponse,
  GetBranchCollectionQueryParams,
  GetBranchesQueryParams
} from '@/lib/convex/data/branches/types';
import {
  toActiveClinicRequestArgs,
  toClinicDetailRequestArgs,
  toClinicListRequestArgs
} from '@/lib/convex/data/clinics/queries';
import type {
  CheckClinicSlugRequest,
  CheckClinicSlugResponse,
  ClearActiveClinicResponse,
  ClinicListResponse,
  GetActiveClinicResponse,
  InviteByCodeRequest,
  InviteByCodeResponse,
  SetActiveClinicRequest,
  SetActiveClinicResponse,
  SwitchClinicRequest,
  SwitchClinicResponse
} from '@/lib/convex/data/clinics/types';
import { toFamilyRequestArgs } from '@/lib/convex/data/families/queries';
import type { FamilyResponse } from '@/lib/convex/data/families/types';
import { toInvoiceRequestArgs } from '@/lib/convex/data/invoices/queries';
import type { InvoiceResponse } from '@/lib/convex/data/invoices/types';
import { toPrescriptionRequestArgs } from '@/lib/convex/data/prescriptions/queries';
import type { PrescriptionResponse } from '@/lib/convex/data/prescriptions/types';
import {
  toExportDownloadUrlRequestArgs,
  toExportJobRequestArgs
} from '@/lib/convex/data/reports/queries';
import type {
  ExportDownloadResponse,
  ExportDownloadUrlResponse,
  ExportJobResponse
} from '@/lib/convex/data/reports/types';
import { toStockItemRequestArgs } from '@/lib/convex/data/stock/queries';
import type { StockItemResponse } from '@/lib/convex/data/stock/types';
import { toTreatmentPlanRequestArgs } from '@/lib/convex/data/treatment-plans/queries';
import type { TreatmentPlanResponse } from '@/lib/convex/data/treatment-plans/types';
import { toVisitListRequestArgs } from '@/lib/convex/data/visits/queries';
import type {
  SyncVisitInvoicesRequest,
  SyncVisitInvoicesResponse,
  VisitListResponse
} from '@/lib/convex/data/visits/types';
import { castConvexArgs } from '@/lib/convex/ids';
import type { FunctionArgs } from 'convex/server';

const TERMINAL_EXPORT_JOB_STATUSES = new Set<ExportJobResponse['status']>([
  'completed',
  'failed',
  'cancelled'
]);
const EXPORT_STATUS_POLL_INTERVAL_MS = 300;
const EXPORT_STATUS_MAX_WAIT_MS = 10 * 60 * 1000;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function getBranches(
  params?: GetBranchesQueryParams
): Promise<BranchListResponse> {
  return await requireConvexClient().query(
    convexApi.branches.listPage,
    toBranchListRequestArgs(params)
  );
}

export async function getBranchCollection(
  params?: GetBranchCollectionQueryParams
): Promise<BranchCollectionResponse> {
  return await requireConvexClient().query(
    convexApi.branches.list,
    toBranchCollectionRequestArgs(params)
  );
}

export async function getClinics(): Promise<ClinicListResponse> {
  return await requireConvexClient().query(
    convexApi.clinics.listForSelection,
    toClinicListRequestArgs()
  );
}

export async function getActiveClinicSelection() {
  return await requireConvexClient().query(
    convexApi.clinics.getActive,
    toActiveClinicRequestArgs()
  );
}

export async function setActiveClinic(
  body: SetActiveClinicRequest
): Promise<SetActiveClinicResponse> {
  return await requireConvexClient().mutation(
    convexApi.clinics.setActive,
    castConvexArgs<FunctionArgs<typeof convexApi.clinics.setActive>>(body)
  );
}

export async function clearActiveClinic(): Promise<ClearActiveClinicResponse> {
  return await requireConvexClient().mutation(
    convexApi.clinics.clearActive,
    {}
  );
}

export async function switchClinic(
  body: SwitchClinicRequest
): Promise<SwitchClinicResponse> {
  await setActiveClinic({ clinicId: body.organizationId });
  const next = await getActiveClinicSelection();
  if (!next) {
    throw new Error('No active clinic after switch');
  }

  return { activeOrganization: next };
}

export async function deleteClinic(): Promise<never> {
  throw new Error('Deleting a clinic is not available.');
}

export async function checkClinicSlug(
  body: CheckClinicSlugRequest
): Promise<CheckClinicSlugResponse> {
  return await requireConvexClient().query(convexApi.clinics.checkSlug, body);
}

export async function inviteByCode(
  _body: InviteByCodeRequest
): Promise<InviteByCodeResponse> {
  void _body;
  throw new Error('Invite by code is not available.');
}

export async function getActiveClinic(): Promise<GetActiveClinicResponse> {
  const active = await getActiveClinicSelection();
  if (!active) {
    throw new Error('No active clinic selected');
  }

  const [doc, branches] = await Promise.all([
    requireConvexClient().query(
      convexApi.clinics.get,
      toClinicDetailRequestArgs()
    ),
    getBranchCollection({ clinicId: active.id })
  ]);
  const mappedBranches = branches.map((branch) => ({
    id: branch.id,
    name: branch.name,
    code: branch.code,
    isMain: branch.isMain
  }));

  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    logo: doc.logo ?? null,
    branchesCount: mappedBranches.length,
    branches: mappedBranches
  };
}

export async function getFamily(familyId: string): Promise<FamilyResponse> {
  return await requireConvexClient().query(
    convexApi.families.get,
    toFamilyRequestArgs(familyId)
  );
}

export async function getInvoice(invoiceId: string): Promise<InvoiceResponse> {
  return await requireConvexClient().query(
    convexApi.invoices.getDetailed,
    toInvoiceRequestArgs(invoiceId)
  );
}

export async function getPrescription(
  prescriptionId: string
): Promise<PrescriptionResponse> {
  return await requireConvexClient().query(
    convexApi.prescriptions.get,
    toPrescriptionRequestArgs(prescriptionId)
  );
}

export async function getStockItem(
  stockItemId: string
): Promise<StockItemResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.getForActiveClinic,
    toStockItemRequestArgs(stockItemId)
  );
}

export async function getTreatmentPlan(
  treatmentPlanId: string
): Promise<TreatmentPlanResponse> {
  return await requireConvexClient().query(
    convexApi.treatmentPlans.getDetailed,
    toTreatmentPlanRequestArgs(treatmentPlanId)
  );
}

export async function getVisitsForSync(
  patientId: string
): Promise<VisitListResponse> {
  return (await requireConvexClient().query(
    convexApi.visits.listDetailed,
    toVisitListRequestArgs({
      patientId,
      limit: 500,
      sortBy: 'scheduledAt',
      sortOrder: 'asc'
    })
  )) as VisitListResponse;
}

export async function syncVisitInvoices(
  body: SyncVisitInvoicesRequest
): Promise<SyncVisitInvoicesResponse> {
  const visits = await getVisitsForSync(body.patientId);

  return { data: visits.data };
}

export async function getExportJob(
  exportJobId: string
): Promise<ExportJobResponse> {
  return await requireConvexClient().query(
    convexApi.exports.get,
    toExportJobRequestArgs(exportJobId)
  );
}

export async function getExportDownloadUrl(
  exportJobId: string
): Promise<ExportDownloadUrlResponse> {
  return await requireConvexClient().query(
    convexApi.exports.getDownloadUrl,
    toExportDownloadUrlRequestArgs(exportJobId)
  );
}

export async function downloadExportFile(
  exportJobId: string
): Promise<ExportDownloadResponse> {
  const download = await getExportDownloadUrl(exportJobId);
  const response = await fetch(download.url);

  if (!response.ok) {
    throw new Error(`Failed to download export file (${response.status})`);
  }

  const blob = await response.blob();

  return {
    blob,
    contentType: response.headers.get('content-type') ?? download.contentType,
    fileName: download.fileName
  };
}

export async function waitForExportJobCompletion(
  exportJobId: string
): Promise<ExportJobResponse> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < EXPORT_STATUS_MAX_WAIT_MS) {
    const exportJob = await getExportJob(exportJobId);

    if (TERMINAL_EXPORT_JOB_STATUSES.has(exportJob.status)) {
      return exportJob;
    }

    await wait(EXPORT_STATUS_POLL_INTERVAL_MS);
  }

  throw new Error('Timed out while waiting for export completion.');
}

export const branchFunctions = {
  getBranches,
  getBranchCollection
};

export const clinicFunctions = {
  getClinics,
  getActiveClinic,
  getActiveClinicSelection,
  setActiveClinic,
  clearActiveClinic,
  switchClinic,
  deleteClinic,
  checkClinicSlug,
  inviteByCode
};

export const invoiceFunctions = {
  getInvoice
};

export const prescriptionFunctions = {
  getPrescription
};

export const treatmentPlanFunctions = {
  getTreatmentPlan
};
