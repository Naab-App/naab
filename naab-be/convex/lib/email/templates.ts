export function createVerificationCodeEmail(params: { code: string }) {
  const code = params.code;

  return {
    subject: `Your Naab verification code: ${code}`,
    text: `Hi,\n\nYour Naab verification code is ${code}.\n\nThis code expires in 15 minutes.`,
    html: `<p>Hi,</p><p>Your Naab verification code is <strong>${code}</strong>.</p><p>This code expires in 15 minutes.</p>`
  };
}
