import { useGlobalStore } from '@/stores/global';

export function useDirection(): 'ltr' | 'rtl' {
  return useGlobalStore((state) => state.direction);
}
