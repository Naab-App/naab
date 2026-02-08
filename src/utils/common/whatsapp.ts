import { appEnv } from '@/config/env';

const WHATSAPP_NUMBER = appEnv.VITE_WHATSAPP_NUMBER;

export function openWhatsApp() {
  if (WHATSAPP_NUMBER) {
    window.open(`https://wa.me/${WHATSAPP_NUMBER}`, '_blank');
  }
}
