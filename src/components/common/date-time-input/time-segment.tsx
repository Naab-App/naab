import * as React from 'react';
import type { FlexibleParseResult } from '@/schemas/common/date-time-picker';
import { cn } from '@/utils/common/cn';

interface TimeSegmentProps {
  value: string;
  onInput: (input: string) => FlexibleParseResult;
  onPrev?: () => void;
  onNext?: () => void;
  onApply?: () => void;
  hasError?: boolean;
  className?: string;
  autoFocus?: boolean;
  direction?: 'ltr' | 'rtl';
  forceTextStart?: boolean;
}

export const TimeSegment = React.forwardRef<
  { focus: () => void },
  TimeSegmentProps
>((props, ref) => {
  const { value, autoFocus, onInput, onPrev, onNext, onApply, className } =
    props;
  const isRtl = props.direction === 'rtl';
  const textAlignment = props.forceTextStart
    ? 'text-start'
    : isRtl
      ? 'text-end'
      : 'text-start';
  const segmentDir = props.forceTextStart ? undefined : 'ltr';
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const autoFocusInitialized = React.useRef(false);

  function beginEditing() {
    setIsEditing(true);
    setEditValue(value);
  }

  React.useImperativeHandle(ref, () => ({
    focus: () => {
      beginEditing();
    }
  }));

  React.useEffect(() => {
    if (isEditing) {
      setEditValue(value);
    }
  }, [value, isEditing]);

  React.useEffect(() => {
    if (!autoFocusInitialized.current && autoFocus) {
      autoFocusInitialized.current = true;
      setIsEditing(true);
      setEditValue(value);
    }
  }, [autoFocus, value]);

  React.useEffect(() => {
    if (isEditing && inputRef.current) {
      if (document.activeElement !== inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }
  }, [isEditing]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = editValue.trim();
      if (!trimmed) {
        setIsEditing(false);

        return;
      }
      const result = onInput(trimmed);
      if (!result.ok) return;
      if (result.changed) return;
      if (trimmed === value) {
        onApply?.();

        return;
      }
      setIsEditing(false);
    } else if (e.key === 'Tab') {
      if (e.shiftKey) {
        e.preventDefault();
        processInput(true);
        onPrev?.();
      } else {
        e.preventDefault();
        processInput(true);
        onNext?.();
      }
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  const processInput = (shouldClose = true) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      void onInput(trimmed);
    }
    if (shouldClose) {
      setIsEditing(false);
    }
  };

  const handleBlur = () => {
    if (editValue.trim()) {
      processInput();
    } else {
      setIsEditing(false);
    }
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      spellCheck={false}
      dir={segmentDir}
      readOnly={!isEditing}
      value={isEditing ? editValue : value}
      onChange={(e) => {
        if (isEditing) {
          setEditValue(e.target.value);
        }
      }}
      onFocus={() => {
        if (!isEditing) {
          beginEditing();
        }
      }}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      placeholder={value || undefined}
      aria-invalid={props.hasError}
      className={cn(
        'min-w-0 w-full bg-transparent border-none outline-none text-sm text-foreground',
        'placeholder:text-muted-foreground',
        textAlignment,
        className
      )}
    />
  );
});

TimeSegment.displayName = 'TimeSegment';
