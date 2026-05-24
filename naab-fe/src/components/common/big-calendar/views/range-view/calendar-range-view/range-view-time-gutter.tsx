import { format, type Locale } from 'date-fns';

interface RangeViewTimeGutterProps {
  hours: number[];
  pixelsPerHour: number;
  totalRowsHeight: number;
  locale: Locale;
}

export function RangeViewTimeGutter(props: RangeViewTimeGutterProps) {
  return (
    <div
      className="relative min-w-[60px] w-12 md:w-18 shrink-0"
      style={{ height: `${props.totalRowsHeight}px` }}
    >
      {props.hours.map((hour, hourIndex) => (
        <div
          key={hour}
          className="absolute inset-x-0"
          style={{
            top: hourIndex * props.pixelsPerHour,
            height: `${props.pixelsPerHour}px`
          }}
        >
          {hourIndex > 0 ? (
            <span className="absolute -top-3 end-1 md:end-2 text-xs text-muted-foreground">
              {format(new Date(1970, 0, 1, hour), 'hh a', {
                locale: props.locale
              })}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
