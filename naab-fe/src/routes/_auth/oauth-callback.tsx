import { createFileRoute } from '@tanstack/react-router';
import { OAuthCallbackPage } from '@/pages/_auth/oauth-callback';

export const Route = createFileRoute('/_auth/oauth-callback')({
  component: OAuthCallbackPage
});
