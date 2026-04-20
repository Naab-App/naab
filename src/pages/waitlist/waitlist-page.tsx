import { WaitlistSplitLayout } from '@/components/pages/waitlist';
import { useWaitlist } from '@/hooks/pages/waitlist/waitlist';

export function WaitlistPage() {
  const waitlist = useWaitlist();

  return <WaitlistSplitLayout waitlist={waitlist} />;
}
