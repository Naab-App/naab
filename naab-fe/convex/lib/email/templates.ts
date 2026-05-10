type VerificationCodeEmailParams = {
  code: string;
  firstName?: string;
};

export function createVerificationCodeEmail({
  code,
  firstName
}: VerificationCodeEmailParams) {
  const greeting = firstName ? `Hi ${firstName},` : 'Hi,';
  const subject = `Your Naab verification code: ${code}`;
  const text = `${greeting}\n\nYour Naab verification code is ${code}.\n\nThis code expires in 15 minutes.`;
  const html = `<p>${greeting}</p><p>Your Naab verification code is <strong>${code}</strong>.</p><p>This code expires in 15 minutes.</p>`;

  return {
    subject,
    text,
    html
  };
}
