import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/assistant')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/assistant'),
    'AssistantPage'
  )
});
