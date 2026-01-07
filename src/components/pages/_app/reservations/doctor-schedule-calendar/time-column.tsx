import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

const PIXELS_PER_HOUR = 64;

interface TimeColumnProps {
  hours: number[];
}

interface TimeColumnComponentProps {
  props: TimeColumnProps;
}

export function TimeColumn(componentProps: TimeColumnComponentProps) {
  const props = componentProps.props;
  const { i18n } = useTranslation();

  const locale = i18n.language === 'ar' ? ar : enUS;

  return (
    <div className="w-16 shrink-0 sticky start-0 z-10 bg-background-surface/30 border-e">
      {props.hours.map((hour, index) => (
        <div key={hour} className="relative" style={{ height: `${PIXELS_PER_HOUR}px` }}>
          <div className="absolute -top-2.5 end-2 flex h-5 items-center">
            {index !== 0 && (
              <span className="text-xs text-text-secondary">
                {format(new Date().setHours(hour, 0, 0, 0), 'h a', { locale })}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
