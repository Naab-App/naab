import * as React from 'react';
import type { DateTimePickerResultHook } from '@/hooks/common/date-time-picker';
import { cn } from '@/utils/common/cn';

interface DurationInputProps {
  dateTimePicker: DateTimePickerResultHook;
  onPrev?: () => void;
  onApply?: () => void;
  hasError?: boolean;
  className?: string;
  direction?: 'ltr' | 'rtl';
}

function formatDurationValue(hours: number, minutes: number): string {
  const h = String(hours).padStart(2, '0');
  const m = String(minutes).padStart(2, '0');

  return `${h}:${m}`;
}

export const DurationInput = React.forwardRef<
  { focus: () => void },
  DurationInputProps
>((props, ref) => {
  const isRtl = props.direction === 'rtl';
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  const displayValue = formatDurationValue(
    props.dateTimePicker.durationHours,
    props.dateTimePicker.durationMinutes
  );

  const handleClick = () => {
    setIsEditing(true);
    setEditValue(displayValue);
  };

  React.useImperativeHandle(ref, () => ({
    focus: () => {
      setIsEditing(true);
      setEditValue(displayValue);
    }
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

  const processInput = (shouldClose = true) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      void props.dateTimePicker.handleDurationInput(trimmed);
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

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        dir="ltr"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={displayValue}
        className={cn(
          'bg-transparent border-none outline-none text-sm text-foreground w-full',
          isRtl ? 'text-end' : 'text-start',
          props.className
        )}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      dir="ltr"
      className={cn(
        'text-sm text-foreground cursor-text w-full',
        isRtl ? 'text-end' : 'text-start',
        props.className
      )}
    >
      {displayValue}
    </button>
  );
});

DurationInput.displayName = 'DurationInput';
