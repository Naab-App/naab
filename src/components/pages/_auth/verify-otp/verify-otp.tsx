import type { VerifyOtpFormSchema } from '@/schemas/pages/_auth/verify-otp';

import { OtpInput } from './otp-input';
import { PageFooter } from './page-footer';
import { PageHeader } from './page-header';
import { Form } from '@/components/common';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import type { VerifyOtpHook } from '@/hooks/pages/_auth/verify-otp';

interface VerifyOtpProps {
  verifyOtp: VerifyOtpHook;
}

export function VerifyOtp(props: VerifyOtpProps) {
  const verifyOtp = props.verifyOtp;
  return (
    <AuthPageWrapper>
      <PageHeader
        email={verifyOtp.email}
        isResetPasswordFlow={verifyOtp.isResetPasswordFlow}
        isTwoFactorFlow={verifyOtp.isTwoFactorFlow}
      />
      <Form<VerifyOtpFormSchema>
        form={verifyOtp.form}
        onSubmit={verifyOtp.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <OtpInput verifyOtp={verifyOtp} />
        <PageFooter verifyOtp={verifyOtp} />
      </Form>
    </AuthPageWrapper>
  );
}
