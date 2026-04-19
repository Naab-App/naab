import type { eventWithTime } from '@rrweb/types';
import { create } from 'zustand';

type RecordingStatus = 'idle' | 'recording' | 'submitting';

interface SessionRecordingState {
  status: RecordingStatus;
  events: eventWithTime[];
  startedAt: number | null;
  stopFn: (() => void) | null;

  beginRecording: () => void;
  attachStopFn: (stopFn: () => void) => void;
  stopRecording: () => void;
  addEvent: (event: eventWithTime) => void;
  openSubmitDialog: () => void;
  reset: () => void;
}

export const useSessionRecordingStore = create<SessionRecordingState>()(
  (set, get) => ({
    status: 'idle',
    events: [],
    startedAt: null,
    stopFn: null,

    beginRecording: () =>
      set({
        status: 'recording',
        events: [],
        startedAt: Date.now(),
        stopFn: null
      }),

    attachStopFn: (stopFn) => set({ stopFn }),

    stopRecording: () => {
      const { stopFn } = get();
      stopFn?.();
      set({ status: 'submitting', stopFn: null });
    },

    addEvent: (event) => set((state) => ({ events: [...state.events, event] })),

    openSubmitDialog: () => set({ status: 'submitting' }),

    reset: () =>
      set({
        status: 'idle',
        events: [],
        startedAt: null,
        stopFn: null
      })
  })
);
