import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import { functions as branchFunctions } from '@/lib/convex/data/branches';
import {
  toActiveClinicRequestArgs,
  toClinicDetailRequestArgs,
  toClinicListRequestArgs,
  toEligibleOwnersRequestArgs,
  toUserInvitationsRequestArgs
} from '@/lib/convex/data/clinics/queries';
import type {
  CheckClinicSlugRequest,
  CheckClinicSlugResponse,
  ClearActiveClinicResponse,
  ClinicListWithOwnerResponse,
  CreateClinicRequest,
  CreateClinicResponse,
  DeleteClinicResponse,
  EligibleOwner,
  EligibleOwnersResponse,
  GetActiveClinicResponse,
  InviteByCodeRequest,
  InviteByCodeResponse,
  LeaveClinicRequest,
  LeaveClinicResponse,
  SetActiveClinicRequest,
  SetActiveClinicResponse,
  SwitchClinicRequest,
  SwitchClinicResponse,
  TransferClinicOwnershipRequest,
  TransferClinicOwnershipResponse,
  UpdateClinicRequest,
  UpdateClinicResponse
} from '@/lib/convex/data/clinics/types';
import { castConvexArgs } from '@/lib/convex/ids';
import type { FunctionArgs } from 'convex/server';

export async function getClinicsFn() {
  return await requireConvexClient().query(
    convexApi.clinics.listForSelection,
    toClinicListRequestArgs()
  );
}

export async function getClinicsWithOwnerFn(): Promise<ClinicListWithOwnerResponse> {
  const list = await getClinicsFn();

  return list.map((clinic) => ({
    id: clinic.id,
    name: clinic.name,
    slug: clinic.slug,
    logo: clinic.logo,
    ownerName: null,
    createdAt: new Date(0).toISOString(),
    hasAccess: clinic.hasAccess,
    isTrialExpired: clinic.isTrialExpired
  }));
}

export async function createClinicFn(
  body: CreateClinicRequest
): Promise<CreateClinicResponse> {
  return await requireConvexClient().mutation(convexApi.clinics.create, body);
}

export async function updateClinicFn(
  clinicId: string,
  body: UpdateClinicRequest
): Promise<UpdateClinicResponse> {
  return await requireConvexClient().mutation(
    convexApi.settings.updateClinicProfile,
    castConvexArgs<FunctionArgs<typeof convexApi.settings.updateClinicProfile>>(
      {
        clinicId,
        ...body
      }
    )
  );
}

export async function updateActiveClinicFn(
  body: UpdateClinicRequest
): Promise<UpdateClinicResponse> {
  const active = await getActiveClinicSelectionFn();
  if (!active) {
    throw new Error('No active clinic selected');
  }

  return await updateClinicFn(active.id, body);
}

export async function deleteClinicFn(
  _organizationId: string
): Promise<DeleteClinicResponse> {
  void _organizationId;
  throw new Error('Deleting a clinic is not available.');
}

export async function setActiveClinicFn(
  body: SetActiveClinicRequest
): Promise<SetActiveClinicResponse> {
  return await requireConvexClient().mutation(
    convexApi.clinics.setActive,
    castConvexArgs<FunctionArgs<typeof convexApi.clinics.setActive>>(body)
  );
}

export async function clearActiveClinicFn(): Promise<ClearActiveClinicResponse> {
  return await requireConvexClient().mutation(
    convexApi.clinics.clearActive,
    {}
  );
}

export async function switchClinicFn(
  body: SwitchClinicRequest
): Promise<SwitchClinicResponse> {
  await setActiveClinicFn({ clinicId: body.organizationId });
  const next = await getActiveClinicSelectionFn();
  if (!next) {
    throw new Error('No active clinic after switch');
  }

  return { activeOrganization: next };
}

export async function getActiveClinicSelectionFn() {
  return await requireConvexClient().query(
    convexApi.clinics.getActive,
    toActiveClinicRequestArgs()
  );
}

export async function getActiveClinicFn(): Promise<GetActiveClinicResponse> {
  const active = await getActiveClinicSelectionFn();
  if (!active) {
    throw new Error('No active clinic selected');
  }

  const [doc, branches] = await Promise.all([
    requireConvexClient().query(
      convexApi.clinics.get,
      toClinicDetailRequestArgs()
    ),
    branchFunctions.getBranchCollection({ clinicId: active.id })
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

export async function listUserInvitationsFn() {
  return await requireConvexClient().query(
    convexApi.invitations.listMine,
    toUserInvitationsRequestArgs()
  );
}

export async function leaveClinicFn(
  _body: LeaveClinicRequest = {}
): Promise<LeaveClinicResponse> {
  void _body;

  return await requireConvexClient().mutation(convexApi.clinics.leave, {});
}

export async function checkClinicSlugFn(
  body: CheckClinicSlugRequest
): Promise<CheckClinicSlugResponse> {
  return await requireConvexClient().query(convexApi.clinics.checkSlug, body);
}

export async function inviteByCodeFn(
  _body: InviteByCodeRequest
): Promise<InviteByCodeResponse> {
  void _body;
  throw new Error('Invite by code is not available.');
}

export async function getEligibleOwnersFn(): Promise<EligibleOwnersResponse> {
  const active = await getActiveClinicSelectionFn();
  if (!active) {
    return { owners: [] };
  }

  const data = await requireConvexClient().query(
    convexApi.accountDeletion.getEligibleOwners,
    toEligibleOwnersRequestArgs()
  );

  return {
    owners: data.owners.filter(
      (owner: EligibleOwner) => owner.organizationId === active.id
    )
  };
}

export async function transferClinicOwnershipFn(
  body: TransferClinicOwnershipRequest
): Promise<TransferClinicOwnershipResponse> {
  return await requireConvexClient().mutation(
    convexApi.clinics.transferOwnership,
    castConvexArgs<FunctionArgs<typeof convexApi.clinics.transferOwnership>>(
      body
    )
  );
}

export const functions = {
  getClinics: getClinicsFn,
  getClinicsWithOwner: getClinicsWithOwnerFn,
  createClinic: createClinicFn,
  updateClinic: updateActiveClinicFn,
  updateClinicById: updateClinicFn,
  deleteClinic: deleteClinicFn,
  setActiveClinic: setActiveClinicFn,
  clearActiveClinic: clearActiveClinicFn,
  switchClinic: switchClinicFn,
  getActiveClinic: getActiveClinicFn,
  getActiveClinicSelection: getActiveClinicSelectionFn,
  listUserInvitations: listUserInvitationsFn,
  leaveClinic: leaveClinicFn,
  checkClinicSlug: checkClinicSlugFn,
  inviteByCode: inviteByCodeFn,
  getEligibleOwners: getEligibleOwnersFn,
  transferClinicOwnership: transferClinicOwnershipFn
};
