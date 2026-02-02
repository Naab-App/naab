export const keys = {
  all: ['account-deletion'] as const,
  ownedClinics: ['account-deletion', 'owned-clinics'] as const,
  eligibleOwners: ['account-deletion', 'eligible-owners'] as const,
  initiate: ['account-deletion', 'initiate'] as const
};

export const accountDeletionKeys = keys;
