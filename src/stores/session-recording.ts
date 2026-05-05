import type { eventWithTime } from '@rrweb/types';
import { create } from 'zustand';

type RecordingStatus = 'idle' | 'recording' | 'submitting';

interface SessionRecordingState {
  status: RecordingStatus;
  startedAt: number | null;
  stopFn: (() => void) | null;
  pendingReplay: boolean;

  beginRecording: () => void;
  attachStopFn: (stopFn: () => void) => void;
  stopRecording: () => void;
  openSubmitDialogWithoutRecording: () => void;
  addEvent: (event: eventWithTime) => void;
  getEventsSnapshot: () => eventWithTime[];
  reset: () => void;
}

let recordingEvents: eventWithTime[] = [];

export const useSessionRecordingStore = create<SessionRecordingState>()(
  (set, get) => ({
    status: 'idle',
    startedAt: null,
    stopFn: null,
    pendingReplay: false,

    beginRecording: () => {
      recordingEvents = [];
      set({
        status: 'recording',
        startedAt: Date.now(),
        stopFn: null,
        pendingReplay: false
      });
    },

    attachStopFn: (stopFn) => set({ stopFn }),

    stopRecording: () => {
      const { stopFn } = get();
      stopFn?.();
      set({ status: 'submitting', stopFn: null, pendingReplay: true });
    },

    openSubmitDialogWithoutRecording: () => {
      recordingEvents = [];
      set({
        status: 'submitting',
        startedAt: null,
        stopFn: null,
        pendingReplay: false
      });
    },

    addEvent: (event) => {
      recordingEvents.push(event);
    },

    getEventsSnapshot: () => [...recordingEvents],

    reset: () => {
      recordingEvents = [];
      set({
        status: 'idle',
        startedAt: null,
        stopFn: null,
        pendingReplay: false
      });
    }
  })
);
