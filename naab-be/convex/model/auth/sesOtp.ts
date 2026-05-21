import { Email } from '@convex-dev/auth/providers/Email';
import { generateRandomString } from '@oslojs/crypto/random';
import type { RandomReader } from '@oslojs/crypto/random';
import { sendSesEmail } from '../../lib/email/ses';
import { createVerificationCodeEmail } from '../../lib/email/templates';

import { VERIFICATION_CODE_LENGTH } from '@naab/shared/validation';

export { VERIFICATION_CODE_LENGTH };
export const VERIFICATION_CODE_MAX_AGE_SECONDS = 60 * 15;

export function createNumericVerificationCode() {
  const random: RandomReader = {
    read(bytes) {
      globalThis.crypto.getRandomValues(
        bytes as Parameters<Crypto['getRandomValues']>[0]
      );
    }
  };

  return generateRandomString(
    random,
    '0123456789',
    VERIFICATION_CODE_LENGTH
  );
}

export const SesOTP = Email({
  id: 'ses-otp',
  maxAge: VERIFICATION_CODE_MAX_AGE_SECONDS,
  async generateVerificationToken() {
    return createNumericVerificationCode();
  },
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
