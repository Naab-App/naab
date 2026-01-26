import { FormContent } from './form-content';
import { PageHeader } from './page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import type { SetNewPasswordHook } from '@/hooks/pages/_auth';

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
