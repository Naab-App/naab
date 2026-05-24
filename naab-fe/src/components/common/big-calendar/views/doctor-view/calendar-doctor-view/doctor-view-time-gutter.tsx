import { format } from 'date-fns';
import type { Locale } from 'date-fns';

interface DoctorViewTimeGutterProps {
  hours: number[];
  pixelsPerHour: number;
  totalRowsHeight: number;
  columnWidth: number;
  locale: Locale;
}

export function DoctorViewTimeGutter(props: DoctorViewTimeGutterProps) {
  return (
    <div
      className="sticky start-0 z-[12] relative shrink-0 border-e bg-background"
      style={{
        width: `${props.columnWidth}px`,
        height: `${props.totalRowsHeight}px`
      }}
    >
      {props.hours.map((hour, hourIndex) =>
        hourIndex === 0 ? null : (
          <div
            key={hour}
            className="absolute inset-x-0 end-2 flex h-5 -translate-y-2.5 items-center"
            style={{ top: `${hourIndex * props.pixelsPerHour}px` }}
          >
            <span className="text-xs text-text-secondary">
              {format(new Date(1970, 0, 1, hour), 'h a', {
                locale: props.locale
              })}
            </span>
          </div>
        )
      )}
    </div>
  );
}
