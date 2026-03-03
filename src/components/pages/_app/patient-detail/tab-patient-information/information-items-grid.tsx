import { TruncateText } from '@/components/common/truncate-text';
import type { TabPatientInformationItem } from '@/hooks/pages/_app/patient-detail/tab-patient-information';

interface InformationItemsGridProps {
  items: TabPatientInformationItem[];
  alignAvailableToEnd?: boolean;
}

export function InformationItemsGrid(props: InformationItemsGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-4">
      {props.items.map((item) => {
        const textAlignClass =
          props.alignAvailableToEnd && !item.isPlaceholder
            ? 'text-end'
            : 'text-start';

        return (
          <div
            key={item.label}
            className={`flex min-w-0 flex-col gap-1 overflow-hidden ${textAlignClass}`}
          >
            <span className="shrink-0 text-xs font-medium text-text-secondary text-start">
              {item.label}
            </span>
            {item.href ? (
              <TruncateText
                as="a"
                href={item.href}
                dir="ltr"
                target={
                  item.href.startsWith('http://') ||
                  item.href.startsWith('https://')
                    ? '_blank'
                    : undefined
                }
                rel={
                  item.href.startsWith('http://') ||
                  item.href.startsWith('https://')
                    ? 'noreferrer'
                    : undefined
                }
                className="text-sm text-primary hover:underline w-full min-w-0 max-w-full"
              >
                {item.value}
              </TruncateText>
            ) : (
              <TruncateText
                as="span"
                className={`text-sm w-full min-w-0 max-w-full ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
              >
                {item.value}
              </TruncateText>
            )}
          </div>
        );
      })}
    </div>
  );
}
