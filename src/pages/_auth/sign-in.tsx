import { AuthTranslatedLinkFooter } from '@/components/pages/_auth/auth-link-footer';
import { AuthTranslatedPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { FormContent } from '@/components/pages/_auth/sign-in/form-content';
import { useSignIn } from '@/hooks/pages/_auth/sign-in';

export function SignInPage() {
  const signIn = useSignIn();

  return (
    <AuthPageWrapper>
      <AuthTranslatedPageHeader
        translationPrefix="signIn.pageHeader"
        variant="stacked"
      />
      <FormContent signIn={signIn} />
      <AuthTranslatedLinkFooter
        to="/sign-up"
        translationPrefix="signIn.formFooter"
        promptKey="accountPrompt"
        linkLabelKey="actionLink"
      />
      {/* <AuthLegalFooter /> */}
    </AuthPageWrapper>
  );
}
