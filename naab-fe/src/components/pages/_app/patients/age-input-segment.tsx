import type { ChangeEvent, KeyboardEvent, Ref } from 'react';

const segmentInputClassName =
  'flex-1 min-w-0 bg-transparent text-center text-text-primary outline-none placeholder:text-text-tertiary disabled:cursor-not-allowed';

interface AgeInputSegmentProps {
  segmentRef: Ref<HTMLInputElement>;
  name?: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  maxLength: number;
  placeholder: string;
}

export function AgeInputSegment(props: AgeInputSegmentProps) {
  return (
    <input
      ref={props.segmentRef}
      name={props.name}
      value={props.value}
      onChange={props.onChange}
      onKeyDown={props.onKeyDown}
      disabled={props.disabled}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      maxLength={props.maxLength}
      placeholder={props.placeholder}
      className={segmentInputClassName}
    />
  );
}
