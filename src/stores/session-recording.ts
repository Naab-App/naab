import type { eventWithTime } from '@rrweb/types';
import { create } from 'zustand';

type RecordingStatus = 'idle' | 'recording' | 'submitting';

interface SessionRecordingState {
  status: RecordingStatus;
  startedAt: number | null;
  stopFn: (() => void) | null;

  beginRecording: () => void;
  attachStopFn: (stopFn: () => void) => void;
  stopRecording: () => void;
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

    beginRecording: () => {
      recordingEvents = [];
      set({
        status: 'recording',
        startedAt: Date.now(),
        stopFn: null
      });
    },

    attachStopFn: (stopFn) => set({ stopFn }),

    stopRecording: () => {
      const { stopFn } = get();
      stopFn?.();
      set({ status: 'submitting', stopFn: null });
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
        stopFn: null
      });
    }
  })
);
