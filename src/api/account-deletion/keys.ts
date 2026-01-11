export const accountDeletionKeys = {
  all: ['account-deletion'] as const,
  ownedClinics: ['account-deletion', 'owned-clinics'] as const,
  status: ['account-deletion', 'status'] as const,
  initiate: ['account-deletion', 'initiate'] as const,
  cancel: ['account-deletion', 'cancel'] as const,
  acceptOwnership: ['account-deletion', 'accept-ownership'] as const,
};
