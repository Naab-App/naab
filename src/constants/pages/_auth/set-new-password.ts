import type { SetNewPasswordFormSchema } from '@/schemas/pages/_auth/set-new-password';

export const FORM_DEFAULT_VALUES: SetNewPasswordFormSchema = {
  password: '',
  confirmPassword: ''
};
