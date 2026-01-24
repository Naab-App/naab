import type { ReactNode } from 'react';

import { AppHeader } from '@/components/core';

interface PageLayoutProps {
  children: ReactNode;
}

export function PageLayout(props: PageLayoutProps) {
  return (
    <div className="flex flex-col h-full w-full overflow-hidden">
      <AppHeader />
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {props.children}
      </div>
    </div>
  );
}
