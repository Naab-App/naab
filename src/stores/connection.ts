import { create } from 'zustand';

export type ConnectionIssue = 'offline' | null;

interface ConnectionState {
  issue: ConnectionIssue;
  setIssue: (issue: ConnectionIssue) => void;
}

export const useConnectionStore = create<ConnectionState>((set) => ({
  issue:
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : null,
  setIssue: (issue) =>
    set((state) => (state.issue === issue ? state : { issue }))
}));
