import { Email } from '@convex-dev/auth/providers/Email';
import { VERIFICATION_CODE_LENGTH } from '@naab/shared/validation';
import { sendSesEmail } from '../../lib/email/ses';
import { createVerificationCodeEmail } from '../../lib/email/templates';

export const VERIFICATION_CODE_MAX_AGE_SECONDS = 60 * 15;

export function createNumericVerificationCode(): string {
  const bytes = new Uint8Array(VERIFICATION_CODE_LENGTH);
  crypto.getRandomValues(bytes);

  return Array.from(bytes, (byte) => (byte % 10).toString()).join('');
}

export const SesOTP = Email({
  id: 'ses-otp',
  maxAge: VERIFICATION_CODE_MAX_AGE_SECONDS,
  generateVerificationToken: () => createNumericVerificationCode(),
  async sendVerificationRequest({ identifier: email, token }) {
    const message = createVerificationCodeEmail({ code: token });
    await sendSesEmail({
      to: email,
      subject: message.subject,
      text: message.text,
      html: message.html
    });
  }
});
