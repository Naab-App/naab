import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/prescriptions')({
  beforeLoad: () => {
    throw redirect({ to: '/medicines' });
  }
});
