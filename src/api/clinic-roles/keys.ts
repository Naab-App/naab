export const keys = {
  all: ['clinic-roles'] as const,
  listForClinic: (clinicId: string | null | undefined) =>
    [...keys.all, 'list-for-clinic', clinicId ?? 'none'] as const
};
