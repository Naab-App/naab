import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';

interface SubscriptionEndedOverlayPreviewState {
  previewSubscriptionEndedOverlay: boolean;
  setPreviewSubscriptionEndedOverlay: (value: boolean) => void;
}

export const useSubscriptionEndedOverlayPreviewStore =
  create(
    persist<SubscriptionEndedOverlayPreviewState>(
      (set) => ({
        previewSubscriptionEndedOverlay: false,
        setPreviewSubscriptionEndedOverlay: (previewSubscriptionEndedOverlay) =>
          set({ previewSubscriptionEndedOverlay })
      }),
      {
        name: 'dms-subscription-ended-overlay-preview',
        storage: createJSONStorage(() => createLocalStorageOrNoop())
      }
    )
  );
