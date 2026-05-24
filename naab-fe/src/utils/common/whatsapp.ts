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

function openWhatsAppUrl(path: string): void {
  const digits = whatsappDigits(WHATSAPP_NUMBER);
  if (!digits) {
    return;
  }

  window.open(`https://wa.me/${digits}${path}`, '_blank', 'noopener,noreferrer');
}

export function openWhatsApp() {
  openWhatsAppUrl('');
}

export function openWhatsAppWithText(fullMessage: string): void {
  const text = truncateForWhatsAppUrl(fullMessage);
  openWhatsAppUrl(`?text=${encodeURIComponent(text)}`);
}
