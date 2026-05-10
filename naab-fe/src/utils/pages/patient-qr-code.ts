const PATIENT_QR_CODE_SIZE = 200;

export function getPatientQrCodeUrl(
  linkToken: string | null | undefined
): string | null {
  const normalizedLinkToken = linkToken?.trim();

  if (!normalizedLinkToken) {
    return null;
  }

  return `https://api.qrserver.com/v1/create-qr-code/?size=${PATIENT_QR_CODE_SIZE}x${PATIENT_QR_CODE_SIZE}&data=${encodeURIComponent(normalizedLinkToken)}`;
}
