import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import type { ConvexBranch, ConvexClinicMemberRow } from '@/lib/convex/api';
import type {
  CancelClinicInvitationRequest,
  CancelClinicInvitationResponse,
  CheckClinicSlugRequest,
  CheckClinicSlugResponse,
  ClinicListWithOwnerResponse,
  CreateClinicRequest,
  CreateClinicResponse,
  CreateCurrencyConversionRequest,
  CurrencyConversionBatchResponse,
  EligibleOwnersResponse,
  GetActiveClinicMemberResponse,
  GetActiveClinicMemberRoleResponse,
  GetActiveClinicResponse,
  GetActiveCurrencyConversionResponse,
  HasClinicPermissionRequest,
  HasClinicPermissionResponse,
  InviteByCodeRequest,
  InviteByCodeResponse,
  LeaveClinicRequest,
  LeaveClinicResponse,
  ListClinicInvitationsResponse,
  ListClinicStaffParams,
  ListClinicStaffResponse,
  ListUserInvitationsResponse,
  SwitchClinicRequest,
  SwitchClinicResponse,
  TransferClinicOwnershipRequest,
  TransferClinicOwnershipResponse,
  UpdateClinicRequest,
  UpdateClinicResponse,
  DeleteClinicResponse
} from '@/lib/convex/api';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

function toIso(ts: number | null | undefined): string {
  return typeof ts === 'number' ? new Date(ts).toISOString() : '';
}

export function mapMemberRow(
  row: ConvexClinicMemberRow,
  clinicId: string
): {
  staff?: import('@/lib/convex/api').StaffMember;
  invite?: import('@/lib/convex/api').StaffInvitation;
} {
  const user = row.user;
  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
      user.name ||
      ''
    : '';
  const email = user?.email ?? '';
  const userDto = {
    id: String(user?._id ?? row.userId),
    name: displayName || email || '—',
    email,
    image: user?.image ?? null
  };
  if (row.status === 'pending') {
    return {
      invite: {
        id: String(row.memberId),
        email,
        role: row.role ?? 'member',
        status: 'pending',
        expiresAt: toIso(row.invitedAt) || new Date().toISOString(),
        organizationId: clinicId,
        inviterId: row.invitedBy ? String(row.invitedBy) : ''
      }
    };
  }

  return {
    staff: {
      id: String(row.memberId),
      userId: String(row.userId),
      role: row.role ?? 'member',
      createdAt: toIso(row.joinedAt),
      user: userDto
    }
  };
}

export async function getClinicsFn() {
  return await requireConvexClient().query(
    convexApi.clinics.listForSelection,
    {}
  );
}

export async function getClinicsWithOwnerFn(): Promise<ClinicListWithOwnerResponse> {
  const list = await getClinicsFn();

  return list.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    logo: c.logo,
    ownerName: null,
    createdAt: new Date(0).toISOString(),
    hasAccess: c.hasAccess,
    isTrialExpired: c.isTrialExpired
  }));
}

export async function createClinicFn(body: CreateClinicRequest) {
  return (await requireConvexClient().mutation(
    convexApi.clinics.create,
    castConvexArgs<FunctionArgs<typeof convexApi.clinics.create>>(body)
  )) as CreateClinicResponse;
}

export async function updateClinicFn(body: UpdateClinicRequest) {
  const active = await requireConvexClient().query(
    convexApi.clinics.getActive,
    {}
  );
  if (!active) {
    throw new Error('No active clinic selected');
  }

  return (await requireConvexClient().mutation(
    convexApi.settings.updateClinicProfile,
    castConvexArgs<
      FunctionArgs<typeof convexApi.settings.updateClinicProfile>
    >({
      clinicId: active.id,
      ...(body.data.name !== undefined ? { name: body.data.name } : {}),
      ...(body.data.logo !== undefined ? { logo: body.data.logo } : {})
    })
  )) as UpdateClinicResponse;
}

export async function deleteClinicFn(
  _organizationId: string
): Promise<DeleteClinicResponse> {
  void _organizationId;
  throw new Error('Deleting a clinic is not available.');
}

export async function switchClinicFn(body: SwitchClinicRequest) {
  await requireConvexClient().mutation(
    convexApi.clinics.setActive,
    castConvexArgs<FunctionArgs<typeof convexApi.clinics.setActive>>({
      clinicId: body.organizationId
    })
  );
  const next = await requireConvexClient().query(
    convexApi.clinics.getActive,
    {}
  );
  if (!next) {
    throw new Error('No active clinic after switch');
  }

  return {
    activeOrganization: {
      id: next.id,
      name: next.name,
      slug: next.slug,
      logo: next.logo
    }
  } as SwitchClinicResponse;
}

export async function getActiveClinicFn(): Promise<GetActiveClinicResponse> {
  const active = await requireConvexClient().query(
    convexApi.clinics.getActive,
    {}
  );
  if (!active) {
    throw new Error('No active clinic selected');
  }
  const [doc, branchRows] = await Promise.all([
    requireConvexClient().query(convexApi.clinics.get, {}),
    requireConvexClient().query(
      convexApi.branches.list,
      castConvexArgs<FunctionArgs<typeof convexApi.branches.list>>({
        clinicId: active.id
      })
    )
  ]);
  const branches: ConvexBranch[] = Array.isArray(branchRows) ? branchRows : [];
  const mappedBranches = branches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    isMain: b.isMain
  }));

  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    logo: doc.logo ?? null,
    currency: (doc.currency === 'USD' || doc.currency === 'ILS'
      ? doc.currency
      : 'ILS') as 'ILS' | 'USD',
    branchesCount: mappedBranches.length,
    branches: mappedBranches
  } as GetActiveClinicResponse;
}

export async function cancelClinicInvitationFn(
  body: CancelClinicInvitationRequest
) {
  return (await requireConvexClient().mutation(
    convexApi.clinicMembers.cancelInvite,
    castConvexArgs<
      FunctionArgs<typeof convexApi.clinicMembers.cancelInvite>
    >({ memberId: body.invitationId })
  )) as CancelClinicInvitationResponse;
}

export async function listClinicInvitationsFn() {
  const active = await requireConvexClient().query(
    convexApi.clinics.getActive,
    {}
  );
  if (!active) {
    return { invitations: [] } as ListClinicInvitationsResponse;
  }
  const rows = await requireConvexClient().query(
    convexApi.clinicMembers.list,
    {}
  );
  const pending = rows
    .filter((r) => r.status === 'pending')
    .map((r) => mapMemberRow(r, active.id).invite)
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return { invitations: pending } as ListClinicInvitationsResponse;
}

export async function getActiveClinicMemberFn() {
  const [user, members] = await Promise.all([
    requireConvexClient().query(convexApi.users.getCurrentUser, {}),
    requireConvexClient().query(convexApi.clinicMembers.list, {})
  ]);
  if (!user) {
    throw new Error('No active member context');
  }
  const row = members.find((m) => m.userId === user._id);
  if (!row) {
    throw new Error('No active member context');
  }
  const u = row.user;

  return {
    id: String(row.memberId),
    userId: String(row.userId),
    role: row.role ?? 'member',
    user: {
      id: String(u?._id ?? row.userId),
      name: u
        ? [u.firstName, u.lastName].filter(Boolean).join(' ').trim() ||
          u.name ||
          ''
        : '',
      email: u?.email ?? '',
      image: u?.image ?? null
    }
  } as GetActiveClinicMemberResponse;
}

export async function getActiveClinicMemberRoleFn() {
  const active = await requireConvexClient().query(
    convexApi.clinics.getActive,
    {}
  );
  if (!active) {
    return {};
  }
  const ctx = await requireConvexClient().query(
    convexApi.clinicMembers.getContext,
    {}
  );

  return {
    role: ctx.role as 'owner' | 'admin' | 'member'
  } as GetActiveClinicMemberRoleResponse;
}

export async function listUserInvitationsFn() {
  return (await requireConvexClient().query(
    convexApi.invitations.listMine,
    {}
  )) as ListUserInvitationsResponse;
}

export async function listClinicStaffFn(params?: ListClinicStaffParams) {
  void params;
  const active = await requireConvexClient().query(
    convexApi.clinics.getActive,
    {}
  );
  if (!active) {
    return { members: [], invitations: [] } as ListClinicStaffResponse;
  }
  const rows = await requireConvexClient().query(
    convexApi.clinicMembers.list,
    {}
  );
  const members: ListClinicStaffResponse['members'] = [];
  const invitations: ListClinicStaffResponse['invitations'] = [];
  for (const row of rows) {
    const m = mapMemberRow(row, active.id);
    if (m.invite) {
      invitations.push(m.invite);
    } else if (m.staff) {
      members.push(m.staff);
    }
  }

  return { members, invitations, meta: undefined } as ListClinicStaffResponse;
}

export async function leaveClinicFn(_body: LeaveClinicRequest) {
  void _body;

  return (await requireConvexClient().mutation(
    convexApi.clinics.leave,
    {}
  )) as LeaveClinicResponse;
}

export async function checkClinicSlugFn(body: CheckClinicSlugRequest) {
  return (await requireConvexClient().query(convexApi.clinics.checkSlug, {
    slug: body.slug
  })) as CheckClinicSlugResponse;
}

export async function hasClinicPermissionFn(body?: HasClinicPermissionRequest) {
  const active = await requireConvexClient().query(
    convexApi.clinics.getActive,
    {}
  );
  if (!active || !body?.permission) {
    return { hasPermission: false } as HasClinicPermissionResponse;
  }
  const ctx = await requireConvexClient().query(
    convexApi.clinicMembers.getContext,
    {}
  );

  return {
    hasPermission: ctx.permissions.includes(body.permission)
  } as HasClinicPermissionResponse;
}

export async function inviteByCodeFn(
  _body: InviteByCodeRequest
): Promise<InviteByCodeResponse> {
  void _body;
  throw new Error('Invite by code is not available.');
}

export async function getEligibleOwnersFn(): Promise<EligibleOwnersResponse> {
  const active = await requireConvexClient().query(
    convexApi.clinics.getActive,
    {}
  );
  if (!active) {
    return { owners: [] };
  }
  const { owners } = await requireConvexClient().query(
    convexApi.accountDeletion.getEligibleOwners,
    {}
  );

  return {
    owners: owners
      .filter((o) => o.organizationId === active.id)
      .map((o) => ({
        id: o.id,
        userId: o.userId,
        name: o.name,
        email: o.email,
        image: o.image,
        organizationId: o.organizationId,
        organizationName: o.organizationName,
        role: o.role
      }))
  };
}

export async function transferClinicOwnershipFn(
  body: TransferClinicOwnershipRequest
): Promise<TransferClinicOwnershipResponse> {
  return (await requireConvexClient().mutation(
    convexApi.clinics.transferOwnership,
    castConvexArgs<
      FunctionArgs<typeof convexApi.clinics.transferOwnership>
    >({ newOwnerId: body.newOwnerId, password: body.password })
  )) as TransferClinicOwnershipResponse;
}

export async function createCurrencyConversionFn(
  body: CreateCurrencyConversionRequest
): Promise<CurrencyConversionBatchResponse> {
  return (await requireConvexClient().mutation(
    convexApi.currencyConversions.create,
    castConvexArgs<
      FunctionArgs<typeof convexApi.currencyConversions.create>
    >({
      targetCurrency: body.targetCurrency,
      rate: body.rate,
      idempotencyKey: body.idempotencyKey,
      note: body.note
    })
  )) as CurrencyConversionBatchResponse;
}

export async function getCurrencyConversionFn(
  conversionId: string
): Promise<CurrencyConversionBatchResponse> {
  return (await requireConvexClient().query(
    convexApi.currencyConversions.get,
    castConvexArgs<
      FunctionArgs<typeof convexApi.currencyConversions.get>
    >({ conversionId })
  )) as CurrencyConversionBatchResponse;
}

export async function getActiveCurrencyConversionFn(): Promise<GetActiveCurrencyConversionResponse> {
  return (await requireConvexClient().query(
    convexApi.currencyConversions.getActive,
    {}
  )) as GetActiveCurrencyConversionResponse;
}

export const functions = {
  getClinics: getClinicsFn,
  getClinicsWithOwner: getClinicsWithOwnerFn,
  createClinic: createClinicFn,
  updateClinic: updateClinicFn,
  deleteClinic: deleteClinicFn,
  switchClinic: switchClinicFn,
  getActiveClinic: getActiveClinicFn,
  cancelClinicInvitation: cancelClinicInvitationFn,
  listClinicInvitations: listClinicInvitationsFn,
  getActiveClinicMember: getActiveClinicMemberFn,
  getActiveClinicMemberRole: getActiveClinicMemberRoleFn,
  listUserInvitations: listUserInvitationsFn,
  listClinicStaff: listClinicStaffFn,
  leaveClinic: leaveClinicFn,
  checkClinicSlug: checkClinicSlugFn,
  hasClinicPermission: hasClinicPermissionFn,
  inviteByCode: inviteByCodeFn,
  getEligibleOwners: getEligibleOwnersFn,
  transferClinicOwnership: transferClinicOwnershipFn,
  createCurrencyConversion: createCurrencyConversionFn,
  getCurrencyConversion: getCurrencyConversionFn,
  getActiveCurrencyConversion: getActiveCurrencyConversionFn
};
