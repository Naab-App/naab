import { AuthTranslatedLinkFooter } from '@/components/pages/_auth/auth-link-footer';
import { AuthTranslatedPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { FormContent } from '@/components/pages/_auth/forgot-password-form-content';
import { useForgotPassword } from '@/hooks/pages/_auth/forgot-password';

export function ForgotPasswordPage() {
  const forgotPassword = useForgotPassword();

  return (
    <AuthPageWrapper>
      <AuthTranslatedPageHeader
        translationPrefix="forgotPassword.pageHeader"
        variant="stacked"
      />
      <FormContent forgotPassword={forgotPassword} />
      <AuthTranslatedLinkFooter
        to="/sign-in"
        translationPrefix="forgotPassword.formFooter"
        linkLabelKey="backToSignIn"
      />
    </AuthPageWrapper>
  );
}
