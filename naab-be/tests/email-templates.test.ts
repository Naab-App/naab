import { describe, expect, test } from 'vitest';
import { createVerificationCodeEmail } from '../convex/lib/email/templates';

describe('createVerificationCodeEmail', () => {
  test('renders the verification code and recipient name', () => {
    const email = createVerificationCodeEmail({ code: '12345', firstName: 'Jane' });

    expect(email.subject).toContain('12345');
    for (const part of [email.text, email.html]) {
      expect(part).toContain('Jane');
      expect(part).toContain('12345');
    }
  });
});
