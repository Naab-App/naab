import type { CSSProperties } from 'react';

interface UseAuthLayoutShellProps {
  quickActionsMode?: 'full' | 'guest' | 'none';
}

export function useAuthLayoutShell(props: UseAuthLayoutShellProps) {
  const isGuestMode = props.quickActionsMode === 'guest';
  const guestTypographyStyle: CSSProperties | undefined = isGuestMode
    ? {
        fontFamily:
          "var(--guest-auth-font-family, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Tahoma, Arial, sans-serif)"
      }
    : undefined;

  return {
    isGuestMode,
    guestTypographyStyle
  };
}
