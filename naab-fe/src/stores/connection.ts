import { create } from 'zustand';

export type ConnectionIssue =
  | 'offline'
  | 'backend-down'
  | 'rate-limited'
  | null;

interface ConnectionState {
  issue: ConnectionIssue;
  setIssue: (issue: ConnectionIssue) => void;
}

function getInitialConnectionIssue(): ConnectionIssue {
  if (isBrowserOffline()) {
    return 'offline';
  }

  return null;
}

export function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && !navigator.onLine;
}

export const useConnectionStore = create<ConnectionState>()((set) => ({
  issue: getInitialConnectionIssue(),
  setIssue: (issue) =>
    set((state) => (state.issue === issue ? state : { issue }))
}));

export function isBlockingConnectionIssue(issue: ConnectionIssue): boolean {
  return issue === 'backend-down' || issue === 'rate-limited';
}
