import * as React from 'react';
import type { FlexibleParseResult } from '@/schemas/common/date-time-picker';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

export interface EditableDateTimeSegmentRef {
  focus: () => void;
}

export interface EditableDateTimeSegmentProps {
  value: string;
  onInput: (input: string) => FlexibleParseResult;
  onPrev?: () => void;
  onNext?: () => void;
  onApply?: () => void;
  autoFocus?: boolean;
  hasError?: boolean;
  className?: string;
  direction?: 'ltr' | 'rtl';
  forceTextStart?: boolean;
  inputMode: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  shiftTabBehavior: 'next' | 'previous';
}

function EditableDateTimeSegmentComponent(
  props: EditableDateTimeSegmentProps,
  ref: React.ForwardedRef<EditableDateTimeSegmentRef>
) {
  const isRtl = props.direction === 'rtl';
  const textAlignment = props.forceTextStart
    ? 'text-start'
    : isRtl
      ? 'text-end'
      : 'text-start';
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const autoFocusInitialized = React.useRef(false);

  function startEditing() {
    setIsEditing(true);
    setEditValue(props.value);
  }

  React.useImperativeHandle(ref, () => ({
    focus: startEditing
  }));

  React.useEffect(() => {
    if (!autoFocusInitialized.current && resolveAutoFocus(!!props.autoFocus)) {
      autoFocusInitialized.current = true;
      startEditing();

      return;
    }
    if (isEditing) {
      setEditValue(props.value);
    }
  }, [props.autoFocus, props.value, isEditing]);

  React.useEffect(() => {
    if (!isEditing || !inputRef.current) {
      return;
    }
    if (document.activeElement !== inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  function commitOnExit() {
    const trimmed = editValue.trim();
    if (trimmed) {
      props.onInput(trimmed);
    }
    setIsEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = editValue.trim();
      if (!trimmed) {
        setIsEditing(false);

        return;
      }
      const result = props.onInput(trimmed);
      if (!result.ok || result.changed) {
        return;
      }
      if (trimmed === props.value) {
        props.onApply?.();

        return;
      }
      setIsEditing(false);

      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      commitOnExit();
      const tabTarget =
        e.shiftKey && props.shiftTabBehavior === 'previous'
          ? props.onPrev
          : props.onNext;
      tabTarget?.();

      return;
    }
    if (e.key === 'Escape') {
      setIsEditing(false);
    }
  }

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode={props.inputMode}
      autoComplete="off"
      spellCheck={false}
      dir={props.forceTextStart ? undefined : 'ltr'}
      readOnly={!isEditing}
      value={isEditing ? editValue : props.value}
      onChange={(e) => {
        if (isEditing) {
          setEditValue(e.target.value);
        }
      }}
      onFocus={() => {
        if (!isEditing) {
          startEditing();
        }
      }}
      onKeyDown={handleKeyDown}
      onBlur={commitOnExit}
      data-invalid={props.hasError}
      className={cn(
        'min-w-0 w-full bg-transparent border-none outline-none text-sm text-foreground',
        textAlignment,
        props.className
      )}
    />
  );
}

export const EditableDateTimeSegment = React.forwardRef(
  EditableDateTimeSegmentComponent
);

EditableDateTimeSegment.displayName = 'EditableDateTimeSegment';
