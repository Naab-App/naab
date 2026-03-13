import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { COUNTRIES } from '@/constants/common/countries';
import { prefetchCachedRemoteAsset } from '@/utils/common/remote-assets';

const FLAG_BASE_URL =
  'https://purecatamphetamine.github.io/country-flag-icons/3x2';

let prefetched = false;

export function usePrefetchCountryFlags() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (prefetched) return;
    prefetched = true;

    void Promise.allSettled(
      COUNTRIES.map((country) =>
        prefetchCachedRemoteAsset(`${FLAG_BASE_URL}/${country.code}.svg`, {
          queryClient
        })
      )
    );
  }, [queryClient]);
}
