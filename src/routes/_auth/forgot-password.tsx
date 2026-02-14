import { createFileRoute } from '@tanstack/react-router';
import { ForgotPasswordPage } from '@/pages/_auth/forgot-password';

export const Route = createFileRoute('/_auth/forgot-password')({
  component: ForgotPasswordPage
});
