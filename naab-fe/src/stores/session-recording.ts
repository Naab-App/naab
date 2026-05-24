import type { eventWithTime } from '@rrweb/types';
import { create } from 'zustand';

type RecordingStatus = 'idle' | 'recording' | 'submitting';

interface SessionRecordingState {
  status: RecordingStatus;
  startedAt: number | null;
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
let recordStopFn: (() => void) | null = null;

const idleState = {
  status: 'idle' as const,
  startedAt: null,
  pendingReplay: false
};

function clearRecordingBuffer() {
  recordingEvents = [];
  recordStopFn = null;
}

export const useSessionRecordingStore = create<SessionRecordingState>()((set) => ({
  ...idleState,

  beginRecording: () => {
    clearRecordingBuffer();
    set({
      status: 'recording',
      startedAt: Date.now(),
      pendingReplay: false
    });
  },

  attachStopFn: (stopFn) => {
    recordStopFn = stopFn;
  },

  stopRecording: () => {
    recordStopFn?.();
    recordStopFn = null;
    set({ status: 'submitting', pendingReplay: true });
  },

  openSubmitDialogWithoutRecording: () => {
    clearRecordingBuffer();
    set({ ...idleState, status: 'submitting' });
  },

  addEvent: (event) => {
    recordingEvents.push(event);
  },

  getEventsSnapshot: () => [...recordingEvents],

  reset: () => {
    clearRecordingBuffer();
    set(idleState);
  }
}));
