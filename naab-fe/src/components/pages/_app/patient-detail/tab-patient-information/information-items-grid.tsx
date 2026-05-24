import { InformationItemValue } from '@/components/pages/_app/patient-detail/tab-patient-information/information-item-value';
import type { TabPatientInformationItem } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import { cn } from '@/utils/common/cn';

interface InformationItemsGridProps {
  items: TabPatientInformationItem[];
  alignAvailableToEnd?: boolean;
}

export function InformationItemsGrid(props: InformationItemsGridProps) {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 @[360px]:grid-cols-2 @[760px]:grid-cols-4 gap-x-6 gap-y-4">
        {props.items.map((item) => {
          const textAlignClass =
            props.alignAvailableToEnd && !item.isPlaceholder
              ? 'text-end'
              : 'text-start';

          return (
            <div
              key={item.label}
              className={cn(
                'flex min-w-0 flex-col gap-1 overflow-hidden',
                textAlignClass
              )}
            >
              <span className="shrink-0 text-xs font-medium text-text-secondary text-start">
                {item.label}
              </span>
              <InformationItemValue
                item={item}
                alignAvailableToEnd={props.alignAvailableToEnd}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
