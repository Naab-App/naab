import { WAITLIST_DASHBOARD_MOCKUP_SRCS } from '@/constants/pages/waitlist-mock-assets';

function preloadDecodedImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      void img.decode().then(resolve, resolve);
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

export function preloadWaitlistMockImages(): Promise<void> {
  return Promise.all(
    WAITLIST_DASHBOARD_MOCKUP_SRCS.map((src) => preloadDecodedImage(src))
  ).then(() => undefined);
}
