export const clinicsKeys = {
  all: ['clinics'] as const,

  // Organizations (clinics)
  lists: () => [...clinicsKeys.all, 'list'] as const,
  list: () => [...clinicsKeys.lists()] as const,
  listWithOwner: () => [...clinicsKeys.all, 'list-with-owner'] as const,
  active: ['clinics', 'active'] as const,

  // Staff (combined members and invitations)
  staffList: () => [...clinicsKeys.all, 'staff'] as const,

  // Members
  members: () => [...clinicsKeys.all, 'members'] as const,
  membersList: () => [...clinicsKeys.members()] as const,
  activeMember: ['clinics', 'members', 'active'] as const,
  activeMemberRole: ['clinics', 'members', 'active-role'] as const,

  // Invitations
  invitations: () => [...clinicsKeys.all, 'invitations'] as const,
  invitationsList: () => [...clinicsKeys.invitations()] as const,
  invitationDetail: (id?: string) =>
    [...clinicsKeys.invitations(), 'detail', id] as const,
  userInvitations: ['clinics', 'invitations', 'user'] as const,

  // Mutations
  create: ['clinics', 'create'] as const,
  update: ['clinics', 'update'] as const,
  delete: ['clinics', 'delete'] as const,
  switch: ['clinics', 'switch'] as const,

  inviteMember: ['clinics', 'invite-member'] as const,
  cancelInvitation: ['clinics', 'cancel-invitation'] as const,
  acceptInvitation: ['clinics', 'accept-invitation'] as const,
  rejectInvitation: ['clinics', 'reject-invitation'] as const,
  removeMember: ['clinics', 'remove-member'] as const,
  deleteStaffMember: ['clinics', 'delete-staff-member'] as const,
  updateMemberRole: ['clinics', 'update-member-role'] as const,
  leave: ['clinics', 'leave'] as const,
  checkSlug: ['clinics', 'check-slug'] as const,
  hasPermission: ['clinics', 'has-permission'] as const
};
