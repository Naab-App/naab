import * as React from 'react';

import { cn } from '@/utils/common';

interface TimeSegmentProps {
  value: string;
  onInput: (input: string) => boolean;
  onPrev?: () => void;
  onNext?: () => void;
  hasError?: boolean;
  className?: string;
  autoFocus?: boolean;
}

export const TimeSegment = React.forwardRef<
  { focus: () => void },
  TimeSegmentProps
>((props, ref) => {
  const { value, autoFocus, onInput, onPrev, onNext, className } = props;
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const autoFocusInitialized = React.useRef(false);

  const handleClick = () => {
    setIsEditing(true);
    setEditValue(value);
  };

  React.useImperativeHandle(ref, () => ({
    focus: () => {
      setIsEditing(true);
      setEditValue(value);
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
      // Only focus/select if document.activeElement is not already the input
      if (document.activeElement !== inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }
  }, [isEditing]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      processInput(false);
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
      onInput(trimmed);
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
        placeholder={value}
        className={cn(
          'bg-transparent border-none outline-none text-sm text-foreground w-full text-end',
          className
        )}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      dir="ltr"
      className={cn('text-sm text-foreground text-end cursor-text', className)}
    >
      {value}
    </button>
  );
});

TimeSegment.displayName = 'TimeSegment';
