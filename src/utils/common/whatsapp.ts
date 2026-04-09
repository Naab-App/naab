import { appEnv } from '@/config/env';

const WHATSAPP_NUMBER = appEnv.VITE_WHATSAPP_NUMBER;

const WHATSAPP_TEXT_MAX_LENGTH = 3500;

function whatsappDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

function truncateForWhatsAppUrl(text: string): string {
  if (text.length <= WHATSAPP_TEXT_MAX_LENGTH) {
    return text;
  }

  return `${text.slice(0, WHATSAPP_TEXT_MAX_LENGTH - 1)}…`;
}

export function openWhatsApp() {
  const digits = whatsappDigits(WHATSAPP_NUMBER);
  if (digits.length > 0) {
    window.open(`https://wa.me/${digits}`, '_blank', 'noopener,noreferrer');
  }
}

export function openWhatsAppWithText(fullMessage: string): void {
  const digits = whatsappDigits(WHATSAPP_NUMBER);
  if (digits.length === 0) {
    return;
  }
  const text = truncateForWhatsAppUrl(fullMessage);
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}
