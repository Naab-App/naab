import { AuthTranslatedLinkFooter } from '@/components/pages/_auth/auth-link-footer';

interface FormFooterProps {
  invitationId?: string;
}

export function FormFooter(props: FormFooterProps) {
  return (
    <AuthTranslatedLinkFooter
      to="/sign-up"
      search={
        props.invitationId ? { invitationId: props.invitationId } : undefined
      }
      translationPrefix="signIn.formFooter"
      promptKey="accountPrompt"
      linkLabelKey="actionLink"
    />
  );
}
