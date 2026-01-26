import { getRouteApi } from '@tanstack/react-router';

import { Form } from '@/components/common';
import { PageLayout } from '@/components/common/page-layout';
import {
  LayoutA,
  LayoutB,
  LayoutC,
  LayoutD,
  LayoutE,
  LayoutG,
  LayoutH,
  LayoutI,
  LayoutPicker
} from '@/components/pages/_app/treatment-plan-layouts';
import { useTreatmentPlanLayoutsDemo } from '@/hooks/pages/_app/treatment-plan-layouts-demo';
import type { LayoutType } from '@/routes/_app/demo.treatment-plan-layouts.$layout';

const routeApi = getRouteApi('/_app/demo/treatment-plan-layouts/$layout');

const LAYOUT_COMPONENTS: Record<
  LayoutType,
  React.ComponentType<{
    treatmentPlan: ReturnType<typeof useTreatmentPlanLayoutsDemo>;
  }>
> = {
  'layout-a': LayoutA,
  'layout-b': LayoutB,
  'layout-c': LayoutC,
  'layout-d': LayoutD,
  'layout-e': LayoutE,
  'layout-g': LayoutG,
  'layout-h': LayoutH,
  'layout-i': LayoutI
};

export function TreatmentPlanLayoutsDemo() {
  const params = routeApi.useParams();
  const treatmentPlan = useTreatmentPlanLayoutsDemo();
  const layout = params.layout as LayoutType;
  const LayoutComponent = LAYOUT_COMPONENTS[layout];

  return (
    <PageLayout>
      <Form form={treatmentPlan.form} onSubmit={treatmentPlan.onSubmit}>
        <div className="flex flex-col h-full">
          <LayoutPicker currentLayout={layout} />
          <div className="flex-1 min-h-0 overflow-hidden">
            <LayoutComponent treatmentPlan={treatmentPlan} />
          </div>
        </div>
      </Form>
    </PageLayout>
  );
}
