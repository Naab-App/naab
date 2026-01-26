import { branchesListQueryOptions } from '@/api/branches';
import { dentistsListQueryOptions } from '@/api/dentists';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { TreatmentPlanLayoutsDemo } from '@/pages/_app/treatment-plan-layouts-demo';

const VALID_LAYOUTS = [
  'layout-a',
  'layout-b',
  'layout-c',
  'layout-d',
  'layout-e',
  'layout-g',
  'layout-h',
  'layout-i'
] as const;

export type LayoutType = (typeof VALID_LAYOUTS)[number];

export const Route = createFileRoute(
  '/_app/demo/treatment-plan-layouts/$layout'
)({
  beforeLoad: ({ params }) => {
    if (!VALID_LAYOUTS.includes(params.layout as LayoutType)) {
      throw redirect({
        to: '/demo/treatment-plan-layouts/$layout',
        params: { layout: 'layout-a' }
      });
    }
  },
  loader: async ({ context }) => {
    // Prefetch common data
    context.queryClient.prefetchQuery(branchesListQueryOptions());
    context.queryClient.prefetchQuery(dentistsListQueryOptions());
    return { isDemo: true };
  },
  component: TreatmentPlanLayoutsDemo
});
