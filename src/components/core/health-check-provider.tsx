import type { ReactNode } from 'react';

import { HealthCheckModal } from './health-check-modal';

interface HealthCheckProviderProps {
  children: ReactNode;
}

export function HealthCheckProvider(props: HealthCheckProviderProps) {
  return (
    <>
      {props.children}
      <HealthCheckModal />
    </>
  );
}
