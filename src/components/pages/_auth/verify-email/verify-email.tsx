import { Form } from '@/components/common/form-wrapper';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { OtpInput } from '@/components/pages/_auth/verify-email/otp-input';
import { PageFooter } from '@/components/pages/_auth/verify-email/page-footer';
import { PageHeader } from '@/components/pages/_auth/verify-email/page-header';
import type { VerifyEmailHook } from '@/hooks/pages/_auth/verify-email';

interface VerifyEmailProps {
  verifyEmail: VerifyEmailHook;
}

export function VerifyEmail(props: VerifyEmailProps) {
  const verifyEmail = props.verifyEmail;

  return (
    <AuthPageWrapper>
      <PageHeader email={verifyEmail.email} />
      <Form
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
