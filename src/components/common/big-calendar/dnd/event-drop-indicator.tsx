interface EventDropIndicatorProps {
  snappedOffsetY: number;
  dayOffset: number;
}

export function EventDropIndicator(props: EventDropIndicatorProps) {
  return (
    <div
      className="absolute inset-x-0 h-full p-1"
      style={{
        top: props.snappedOffsetY,
        transform: `translateX(${props.dayOffset * 100}%)`,
        pointerEvents: 'none'
      }}
    >
      <div className="mx-1 h-full rounded-md border-2 border-dashed border-primary bg-primary/20" />
    </div>
  );
}
