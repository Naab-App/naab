import type { ListClinicStaffParams } from './types';

export const keys = {
  all: ['clinics'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: () => [...keys.lists()] as const,
  listWithOwner: () => [...keys.all, 'list-with-owner'] as const,
  active: ['clinics', 'active'] as const,

  staff: () => [...keys.all, 'staff'] as const,
  staffList: (params?: ListClinicStaffParams) =>
    [...keys.staff(), params] as const,

  members: () => [...keys.all, 'members'] as const,
  membersList: () => [...keys.members()] as const,
  activeMember: ['clinics', 'members', 'active'] as const,
  activeMemberRole: ['clinics', 'members', 'active-role'] as const,

  invitations: () => [...keys.all, 'invitations'] as const,
  invitationsList: () => [...keys.invitations()] as const,
  invitationDetail: (id?: string) =>
    [...keys.invitations(), 'detail', id] as const,
  userInvitations: ['clinics', 'invitations', 'user'] as const,

  create: ['clinics', 'create'] as const,
  update: ['clinics', 'update'] as const,
  delete: ['clinics', 'delete'] as const,
  switch: ['clinics', 'switch'] as const,

  inviteMember: ['clinics', 'invite-member'] as const,
  inviteByCode: ['clinics', 'invite-by-code'] as const,
  cancelInvitation: ['clinics', 'cancel-invitation'] as const,
  acceptInvitation: ['clinics', 'accept-invitation'] as const,
  rejectInvitation: ['clinics', 'reject-invitation'] as const,
  removeMember: ['clinics', 'remove-member'] as const,
  deleteStaffMember: ['clinics', 'delete-staff-member'] as const,
  updateMemberRole: ['clinics', 'update-member-role'] as const,
  leave: ['clinics', 'leave'] as const,
  checkSlug: ['clinics', 'check-slug'] as const,
  hasPermission: ['clinics', 'has-permission'] as const,

  transferOwnership: () => [...keys.all, 'transfer-ownership'] as const,
  eligibleOwners: () =>
    [...keys.transferOwnership(), 'eligible-owners'] as const,
  requestTransferOtp: ['clinics', 'transfer-ownership', 'request-otp'] as const,
  confirmTransfer: ['clinics', 'transfer-ownership', 'confirm'] as const,

  currencyConversion: () => [...keys.all, 'currency-conversion'] as const,
  createCurrencyConversion: [
    'clinics',
    'currency-conversion',
    'create'
  ] as const,
  activeCurrencyConversion: [
    'clinics',
    'currency-conversion',
    'active'
  ] as const,
  currencyConversionDetail: (conversionId: string) =>
    [...keys.currencyConversion(), conversionId] as const
};

export const clinicsKeys = keys;
