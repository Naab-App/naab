import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';
import { setFieldIfChanged } from '@/stores/zustand-utils';

interface SubscriptionEndedOverlayPreviewState {
  previewSubscriptionEndedOverlay: boolean;
  setPreviewSubscriptionEndedOverlay: (value: boolean) => void;
}

export const useSubscriptionEndedOverlayPreviewStore =
  create<SubscriptionEndedOverlayPreviewState>()(
    persist(
      (set) => ({
        previewSubscriptionEndedOverlay: false,
        setPreviewSubscriptionEndedOverlay: (value) =>
          setFieldIfChanged(set, 'previewSubscriptionEndedOverlay', value)
      }),
      {
        name: 'dms-subscription-ended-overlay-preview',
        storage: createJSONStorage(createLocalStorageOrNoop)
      }
    )
  );
