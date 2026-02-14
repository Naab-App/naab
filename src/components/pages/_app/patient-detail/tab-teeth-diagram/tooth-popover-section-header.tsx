interface ToothPopoverSectionHeaderProps {
  label: string;
  style: React.CSSProperties;
}

export function ToothPopoverSectionHeader(
  props: ToothPopoverSectionHeaderProps
) {
  return (
    <div
      className="absolute start-0 top-0 flex w-full items-center gap-2 px-1 pb-1 pt-2"
      style={props.style}
    >
      <span className="text-xs font-semibold tracking-wide text-text-tertiary">
        {props.label}
      </span>
      <div className="h-px flex-1 bg-border-default" />
    </div>
  );
}
