import type { ReactNode } from 'react';
import { QuickActions } from '@/components/common/quick-actions';

interface BlockingOverlayShellProps {
  children: ReactNode;
}

export function BlockingOverlayShell(props: BlockingOverlayShellProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-100 flex items-center justify-center bg-background-base">
      <QuickActions />
      {props.children}
    </div>
  );
}
