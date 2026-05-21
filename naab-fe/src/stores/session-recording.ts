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

const idleState = {
  status: 'idle' as const,
  startedAt: null,
  stopFn: null,
  pendingReplay: false
};

export const useSessionRecordingStore = create<SessionRecordingState>()(
  (set, get) => ({
    ...idleState,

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
      get().stopFn?.();
      set({ status: 'submitting', stopFn: null, pendingReplay: true });
    },

    openSubmitDialogWithoutRecording: () => {
      recordingEvents = [];
      set({ ...idleState, status: 'submitting' });
    },

    addEvent: (event) => {
      recordingEvents.push(event);
    },

    getEventsSnapshot: () => [...recordingEvents],

    reset: () => {
      recordingEvents = [];
      set(idleState);
    }
  })
);
