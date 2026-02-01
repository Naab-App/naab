const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER;

export function openWhatsApp() {
  if (WHATSAPP_NUMBER) {
    window.open(`https://wa.me/${WHATSAPP_NUMBER}`, '_blank');
  }
}
