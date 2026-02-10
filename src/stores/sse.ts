import { create } from 'zustand';

import type { SSEConnectionStatus } from '@/lib/sse/types';

interface SSEState {
  connectionStatus: SSEConnectionStatus;
  setConnectionStatus: (status: SSEConnectionStatus) => void;
}

export const useSSEStore = create<SSEState>()((set) => ({
  connectionStatus: 'disconnected',
  setConnectionStatus: (status: SSEConnectionStatus) =>
    set({ connectionStatus: status })
}));
