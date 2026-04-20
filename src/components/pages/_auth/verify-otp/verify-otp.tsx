import type { VerifyOtpFormSchema } from '@/schemas/pages/_auth/verify-otp';
import { Form } from '@/components/common/form-wrapper';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { OtpInput } from '@/components/pages/_auth/verify-otp/otp-input';
import { PageFooter } from '@/components/pages/_auth/verify-otp/page-footer';
import { PageHeader } from '@/components/pages/_auth/verify-otp/page-header';
import type { VerifyOtpHook } from '@/hooks/pages/_auth/verify-otp';

interface VerifyOtpProps {
  verifyOtp: VerifyOtpHook;
}

export function VerifyOtp(props: VerifyOtpProps) {
  const verifyOtp = props.verifyOtp;

  return (
    <AuthPageWrapper>
      <PageHeader verifyOtp={verifyOtp} />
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
