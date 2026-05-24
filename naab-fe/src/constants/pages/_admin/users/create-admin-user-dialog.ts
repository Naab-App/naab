import type { CreateAdminUserDialogFormSchema } from '@/schemas/pages/_admin/users/create-admin-user-dialog';

export const FORM_DEFAULT_VALUES: CreateAdminUserDialogFormSchema = {
  firstName: '',
  lastName: '',
  email: '',
  password: ''
};
