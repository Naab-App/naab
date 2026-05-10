import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { FormContent } from '@/components/pages/_auth/set-new-password/form-content';
import { PageHeader } from '@/components/pages/_auth/set-new-password/page-header';
import type { SetNewPasswordHook } from '@/hooks/pages/_auth/set-new-password';

interface SetNewPasswordProps {
  setNewPassword: SetNewPasswordHook;
}

export function SetNewPassword(props: SetNewPasswordProps) {
  return (
    <AuthPageWrapper>
      <PageHeader />
      <FormContent setNewPassword={props.setNewPassword} />
    </AuthPageWrapper>
  );
}
