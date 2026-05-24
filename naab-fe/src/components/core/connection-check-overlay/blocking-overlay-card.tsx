import type { ReactNode } from 'react';

interface BlockingOverlayCardProps {
  children: ReactNode;
}

export function BlockingOverlayCard(props: BlockingOverlayCardProps) {
  return <div className="mx-4 w-full max-w-md">{props.children}</div>;
}
