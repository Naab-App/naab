import { describe, expect, test } from 'vitest';
import { createVerificationCodeEmail } from '../convex/lib/email/templates';

describe('createVerificationCodeEmail', () => {
  test('renders the verification code in subject and body', () => {
    const email = createVerificationCodeEmail({ code: '12345' });

    expect(email.subject).toContain('12345');
    for (const part of [email.text, email.html]) {
      expect(part).toContain('12345');
      expect(part).toContain('15 minutes');
    }
  });
});
