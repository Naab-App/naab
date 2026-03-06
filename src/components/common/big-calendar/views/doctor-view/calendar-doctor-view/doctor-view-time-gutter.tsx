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
      className="sticky start-0 z-[12] shrink-0 border-e bg-background"
      style={{ width: `${props.columnWidth}px` }}
    >
      <div
        className="relative transition-[height] duration-200 ease-out"
        style={{ height: `${props.totalRowsHeight}px` }}
      >
        {props.hours.map((hour, hourIndex) => (
          <div
            key={hour}
            className="absolute inset-x-0 transition-[height,transform] duration-200 ease-out"
            style={{
              height: `${props.pixelsPerHour}px`,
              transform: `translateY(${hourIndex * props.pixelsPerHour}px)`
            }}
          >
            <div className="absolute -top-2.5 end-2 z-0 flex h-5 items-center">
              {hourIndex !== 0 && (
                <span className="text-xs text-text-secondary">
                  {format(new Date().setHours(hour, 0, 0, 0), 'h a', {
                    locale: props.locale
                  })}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
