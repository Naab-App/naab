import { verifyOtpSearchSchema } from '@/schemas/routes/_auth/verify-otp';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { VerifyOtpPage } from '@/pages/_auth/verify-otp';

export const Route = createFileRoute('/_auth/verify-otp')({
  component: VerifyOtpPage,
  validateSearch: verifyOtpSearchSchema,
  beforeLoad: ({ search }) => {
    const isTwoFactorFlow = search.type === 'two-factor';
    const willRedirect = !search.email && !isTwoFactorFlow;
    // #region agent log
    if (typeof fetch !== 'undefined') {
      fetch('http://127.0.0.1:7257/ingest/b2c160e3-6ca1-49c3-9299-ff72fafc5b62',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'verify-otp.tsx:beforeLoad',message:'Verify-OTP beforeLoad',data:{hasEmail:!!search.email,type:search.type,isTwoFactorFlow,willRedirect},timestamp:Date.now(),hypothesisId:'H4'})}).catch(()=>{});
    }
    // #endregion
    if (willRedirect) {
      throw redirect({ to: '/sign-in' });
    }
  }
});
