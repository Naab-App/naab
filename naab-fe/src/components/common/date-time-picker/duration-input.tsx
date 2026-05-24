import * as React from 'react';
import type { DateTimePickerResultHook } from '@/hooks/common/date-time-picker';
import { cn } from '@/utils/common/cn';

interface DurationInputProps {
  dateTimePicker: DateTimePickerResultHook;
  onPrev?: () => void;
  onApply?: () => void;
  className?: string;
  direction?: 'ltr' | 'rtl';
}

function formatDurationValue(hours: number, minutes: number): string {
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export const DurationInput = React.forwardRef<
  { focus: () => void },
  DurationInputProps
>((props, ref) => {
  const isRtl = props.direction === 'rtl';
  const textAlignment = isRtl ? 'text-end' : 'text-start';
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  const displayValue = formatDurationValue(
    props.dateTimePicker.durationHours,
    props.dateTimePicker.durationMinutes
  );

  function beginEditing() {
    setIsEditing(true);
    setEditValue(displayValue);
  }

  React.useImperativeHandle(ref, () => ({
    focus: beginEditing
  }));

  React.useEffect(() => {
    if (isEditing) {
      setEditValue(displayValue);
    }
  }, [displayValue, isEditing]);

  React.useEffect(() => {
    if (isEditing && inputRef.current) {
      if (document.activeElement !== inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }
  }, [isEditing]);

  const processInput = (shouldClose = true) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      void props.dateTimePicker.handleDurationInput(trimmed);
    }
    if (shouldClose) {
      setIsEditing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = editValue.trim();
      if (!trimmed) {
        setIsEditing(false);

        return;
      }
      const result = props.dateTimePicker.handleDurationInput(trimmed);
      if (!result.ok) return;
      if (result.changed) return;
      if (trimmed === displayValue) {
        props.onApply?.();

        return;
      }
      setIsEditing(false);
    } else if (e.key === 'Tab') {
      if (e.shiftKey) {
        e.preventDefault();
        processInput(true);
        props.onPrev?.();
      } else {
        processInput(true);
      }
    } else if (e.key === 'Escape') {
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
      dir="ltr"
      readOnly={!isEditing}
      value={isEditing ? editValue : displayValue}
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
      placeholder={displayValue}
      className={cn(
        'cursor-text min-w-0 w-full bg-transparent border-none outline-none text-sm text-foreground',
        textAlignment,
        props.className
      )}
    />
  );
});

DurationInput.displayName = 'DurationInput';
