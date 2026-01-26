import { useSessionWatcher } from '@/hooks/core/session-watcher';

import { useAuthStore } from '@/stores/auth';

export function SessionWatcher() {
  useSessionWatcher();
  return null;
}
