import { AuthTranslatedPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { FormContent } from '@/components/pages/_auth/set-new-password/form-content';
import { useSetNewPassword } from '@/hooks/pages/_auth/set-new-password';

export function SetNewPasswordPage() {
  const setNewPassword = useSetNewPassword();

  return (
    <AuthPageWrapper>
      <AuthTranslatedPageHeader
        translationPrefix="setNewPassword.pageHeader"
        variant="stacked"
      />
      <FormContent setNewPassword={setNewPassword} />
    </AuthPageWrapper>
  );
}
