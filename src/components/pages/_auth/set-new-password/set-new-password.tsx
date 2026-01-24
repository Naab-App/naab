import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import type { SetNewPasswordHook } from '@/hooks/pages/_auth';

import { FormContent } from './form-content';
import { PageHeader } from './page-header';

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
