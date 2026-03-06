import { useEffect } from 'react';
import { COUNTRIES } from '@/constants/common/countries';

const FLAG_BASE_URL =
  'https://purecatamphetamine.github.io/country-flag-icons/3x2';

let prefetched = false;

export function usePrefetchCountryFlags() {
  useEffect(() => {
    if (prefetched) return;
    prefetched = true;

    for (const country of COUNTRIES) {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'image';
      link.href = `${FLAG_BASE_URL}/${country.code}.svg`;
      document.head.appendChild(link);
    }
  }, []);
}
