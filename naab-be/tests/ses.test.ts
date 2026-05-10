import { describe, expect, test, vi } from 'vitest';
import { ERROR_CODES, isAppErrorWithCode } from '../convex/lib/errors';

const sendMock = vi.fn();

vi.mock('@aws-sdk/client-sesv2', () => ({
  SESv2Client: class {
    send = sendMock;
  },
  SendEmailCommand: class {
    constructor(public readonly input: unknown) {}
  }
}));

import { sendSesEmail } from '../convex/lib/email/ses';

describe('sendSesEmail', () => {
  test('throws AppError(EMAIL_DELIVERY_FAILED) when SES rejects the recipient identity', async () => {
    process.env.AWS_SES_REGION = 'eu-north-1';
    process.env.AWS_SES_ACCESS_KEY_ID = 'test-key';
    process.env.AWS_SES_SECRET_ACCESS_KEY = 'test-secret';
    process.env.AWS_SES_FROM_EMAIL = 'noreply@example.com';

    sendMock.mockRejectedValueOnce(
      Object.assign(
        new Error(
          'Email address is not verified. The following identities failed the check.'
        ),
        { name: 'MessageRejected' }
      )
    );

    try {
      await sendSesEmail({
        to: 'test@gmail.com',
        subject: 'Your code',
        text: '123456'
      });
      throw new Error('expected sendSesEmail to throw');
    } catch (error) {
      expect(
        isAppErrorWithCode(error, ERROR_CODES.EMAIL_DELIVERY_FAILED)
      ).toBe(true);
    }
  });
});
