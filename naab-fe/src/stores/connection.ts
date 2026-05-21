import { create } from 'zustand';
import { setFieldIfChanged } from '@/stores/zustand-utils';
import { isBrowserOffline } from '@/utils/common/network-status';

export type ConnectionIssue = 'offline' | null;

interface ConnectionState {
  issue: ConnectionIssue;
  setIssue: (issue: ConnectionIssue) => void;
}

const initialIssue: ConnectionIssue = isBrowserOffline() ? 'offline' : null;

export const useConnectionStore = create<ConnectionState>()((set) => ({
  issue: initialIssue,
  setIssue: (issue) => setFieldIfChanged(set, 'issue', issue)
}));

export function isBlockingConnectionIssue(issue: ConnectionIssue): boolean {
  return issue !== null;
}
