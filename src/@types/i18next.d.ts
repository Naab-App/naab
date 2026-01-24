import type { defaultNS, resources } from '@/integrations/i18n/config';
import 'i18next';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: (typeof resources)['en'];
  }
}
