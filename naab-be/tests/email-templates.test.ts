import { describe, expect, test } from 'vitest';
import { createVerificationCodeEmail } from '../convex/lib/email/templates';

describe('createVerificationCodeEmail', () => {
  test('renders the verification code and recipient name', () => {
    const email = createVerificationCodeEmail({
      code: '12345',
      firstName: 'Jane'
    });

    expect(email.subject).toContain('12345');
    expect(email.text).toContain('Jane');
    expect(email.text).toContain('12345');
    expect(email.html).toContain('Jane');
    expect(email.html).toContain('12345');
  });
});
