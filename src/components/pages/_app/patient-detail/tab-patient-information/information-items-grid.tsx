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
            className={`flex flex-col gap-1 ${textAlignClass}`}
          >
            <span className="text-xs font-medium text-text-secondary text-start">
              {item.label}
            </span>
            {item.href ? (
              <a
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
                className="text-sm text-primary hover:underline"
              >
                {item.value}
              </a>
            ) : (
              <span
                className={`text-sm ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
              >
                {item.value}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
