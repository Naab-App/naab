import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import { Toaster } from '@/components/ui/sonner';

export default function Layout() {
  return (
    <>
      <ReactQueryDevtools buttonPosition="bottom-right" />
      <Toaster />
    </>
  );
}
