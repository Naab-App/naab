import type { TFunction } from 'i18next';
import z from 'zod';
import { EDITABLE_STAFF_ROLES } from '@/constants/pages/_app/staff';

export type { StaffRole } from '@/constants/pages/_app/staff';

export function createEditStaffFormSchema(t: TFunction) {
  return z.object({
    role: z.enum(EDITABLE_STAFF_ROLES, {
      message: t('staff.editStaffDialog.validation.roleRequired')
    })
  });
}

export type EditStaffDialogFormSchema = z.infer<
  ReturnType<typeof createEditStaffFormSchema>
>;
