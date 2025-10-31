import { createFileRoute } from '@tanstack/react-router';

import { EnterPinPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/enter-pin')({
  component: EnterPinPage,
  staticData: {
    isAuthRoute: true
  }
});
