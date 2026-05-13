import { createFileRoute } from '@tanstack/react-router';
import { SessionReplayPage } from '@/pages/session-replay/session-replay';

export const Route = createFileRoute('/session-replay/$sessionReplayId')({
  component: SessionReplayPage
});
