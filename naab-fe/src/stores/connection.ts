import { create } from 'zustand';
import { isBrowserOffline } from '@/utils/common/network-status';

export type ConnectionIssue = 'offline' | null;

interface ConnectionState {
  issue: ConnectionIssue;
  setIssue: (issue: ConnectionIssue) => void;
}

export const useConnectionStore = create<ConnectionState>()((set) => ({
  issue: isBrowserOffline() ? 'offline' : null,
  setIssue: (issue) =>
    set((state) => (state.issue === issue ? state : { issue }))
}));
