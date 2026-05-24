import type { TFunction } from 'i18next';
import z from 'zod';
import { STAFF_ROLES } from '@/constants/pages/_app/staff';

export {
  EDITABLE_STAFF_ROLES,
  STAFF_ROLES
} from '@/constants/pages/_app/staff';
export type { StaffRole } from '@/constants/pages/_app/staff';

export function createEditStaffFormSchema(t: TFunction) {
  return z.object({
    role: z.enum(STAFF_ROLES, {
      message: t('staff.editStaffDialog.validation.roleRequired')
    }),
    commissionRate: z
      .number()
      .int({
        message: t('common.validation.numberExceededMax')
      })
      .min(0, {
        message: t('staff.editStaffDialog.validation.commissionRateMin')
      })
      .max(100, {
        message: t('common.validation.numberExceededMax')
      })
      .nullish()
  });
}

export type EditStaffDialogFormSchema = z.infer<
  ReturnType<typeof createEditStaffFormSchema>
>;
