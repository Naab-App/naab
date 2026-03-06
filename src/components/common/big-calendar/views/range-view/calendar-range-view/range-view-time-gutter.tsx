import { format } from 'date-fns';
import type { Locale } from 'date-fns';

interface RangeViewTimeGutterProps {
  hours: number[];
  pixelsPerHour: number;
  totalRowsHeight: number;
  locale: Locale;
}

export function RangeViewTimeGutter(props: RangeViewTimeGutterProps) {
  return (
    <div
      className="relative min-w-[60px] w-12 md:w-18 shrink-0 transition-[height] duration-200 ease-out"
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
          <div className="absolute -top-3 end-1 md:end-2 flex h-6 items-center">
            {hourIndex !== 0 && (
              <span className="text-xs text-muted-foreground">
                {format(new Date().setHours(hour, 0, 0, 0), 'hh a', {
                  locale: props.locale
                })}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
