import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import { toBranchCollectionRequestArgs } from '@/lib/convex/data/branches/queries';
import type { BranchCollectionResponse } from '@/lib/convex/data/branches/types';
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
import { castConvexArgs } from '@/lib/convex/ids';
import type { FunctionArgs } from 'convex/server';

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

async function getBranchCollectionForClinic(
  clinicId: string
): Promise<BranchCollectionResponse> {
  return await requireConvexClient().query(
    convexApi.branches.list,
    toBranchCollectionRequestArgs({ clinicId })
  );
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
    getBranchCollectionForClinic(active.id)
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
