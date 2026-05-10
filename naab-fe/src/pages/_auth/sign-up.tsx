import { useSearch } from '@tanstack/react-router';
import { AuthTranslatedLinkFooter } from '@/components/pages/_auth/auth-link-footer';
import { AuthTranslatedPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { FormContent } from '@/components/pages/_auth/sign-up/form-content';
import { useSignUp } from '@/hooks/pages/_auth/sign-up';

export function SignUpPage() {
  const signUp = useSignUp();
  const { invitationId } = useSearch({ from: '/_auth/sign-up' });

  return (
    <AuthPageWrapper>
      <AuthTranslatedPageHeader
        translationPrefix="signUp.pageHeader"
        variant="stacked"
      />
      <FormContent signUp={signUp} />
      <AuthTranslatedLinkFooter
        to="/sign-in"
        search={invitationId ? { invitationId } : undefined}
        translationPrefix="signUp.formFooter"
        promptKey="accountPrompt"
        linkLabelKey="actionLink"
      />
      {/* <AuthLegalFooter /> */}
    </AuthPageWrapper>
  );
}
