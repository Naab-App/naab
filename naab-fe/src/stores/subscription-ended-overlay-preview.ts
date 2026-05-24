import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';

interface SubscriptionEndedOverlayPreviewState {
  previewSubscriptionEndedOverlay: boolean;
}

export const useSubscriptionEndedOverlayPreviewStore =
  create<SubscriptionEndedOverlayPreviewState>()(
    persist(
      (): SubscriptionEndedOverlayPreviewState => ({
        previewSubscriptionEndedOverlay: false
      }),
    {
      name: 'dms-subscription-ended-overlay-preview',
      storage: createJSONStorage(createLocalStorageOrNoop)
    }
  )
);
