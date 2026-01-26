import * as React from 'react';

import { cn } from '@/utils/common';

interface DateSegmentProps {
  value: string;
  onInput: (input: string) => boolean;
  onNext?: () => void;
  autoFocus?: boolean;
  hasError?: boolean;
  className?: string;
}

export const DateSegment = React.forwardRef<
  { focus: () => void },
  DateSegmentProps
>((props, ref) => {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleClick = () => {
    setIsEditing(true);
    setEditValue(props.value);
  };

  React.useImperativeHandle(ref, () => ({
    focus: () => {
      setIsEditing(true);
      setEditValue(props.value);
    }
  }));

  React.useEffect(() => {
    if (props.autoFocus) {
      setIsEditing(true);
      setEditValue(props.value);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (isEditing) {
      setEditValue(props.value);
    }
  }, [props.value, isEditing]);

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
      processInput(false); // Keep editing on Enter
    } else if (e.key === 'Tab') {
      e.preventDefault();
      processInput(true); // Close editing on Tab
      props.onNext?.();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  const processInput = (shouldClose = true) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      props.onInput(trimmed);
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
        placeholder={props.value}
        className={cn(
          'bg-transparent border-none outline-none text-sm text-foreground w-full text-end',
          props.className
        )}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'text-sm text-foreground text-start cursor-text',
        props.className
      )}
    >
      {props.value}
    </button>
  );
});

DateSegment.displayName = 'DateSegment';
