import type { VerifyEmailHook } from '@/hooks/pages/_auth/verify-email';
import type { VerifyEmailFormSchema } from '@/schemas/pages/_auth/verify-email';

import { Form } from '@/components/common';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';

import { OtpInput } from './otp-input';
import { PageFooter } from './page-footer';
import { PageHeader } from './page-header';

interface VerifyEmailProps {
  verifyEmail: VerifyEmailHook;
}

export function VerifyEmail(props: VerifyEmailProps) {
  const verifyEmail = props.verifyEmail;
  
  return (
    <AuthPageWrapper>
      <PageHeader email={verifyEmail.email} />
      <Form<VerifyEmailFormSchema>
        form={verifyEmail.form}
        onSubmit={verifyEmail.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <OtpInput verifyEmail={verifyEmail} />
        <PageFooter verifyEmail={verifyEmail} />
      </Form>
    </AuthPageWrapper>
  );
}
