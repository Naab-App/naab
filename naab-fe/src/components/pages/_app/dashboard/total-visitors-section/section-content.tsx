import { SectionContentChart } from '@/components/pages/_app/dashboard/total-visitors-section/section-content-chart';
import type { SectionContentHook } from '@/hooks/pages/_app/dashboard/section-content';

interface SectionContentProps {
  sectionContent: SectionContentHook;
}

export function SectionContent(props: SectionContentProps) {
  return <SectionContentChart sectionContent={props.sectionContent} />;
}
