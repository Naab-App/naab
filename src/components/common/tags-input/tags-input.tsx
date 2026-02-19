import { type KeyboardEvent, useRef, useState } from 'react';
import { XIcon } from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/common/cn';

interface TagsInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  maxTags?: number;
  className?: string;
  disabled?: boolean;
}

export function TagsInput(props: TagsInputProps) {
  const {
    value = [],
    onChange,
    placeholder = 'Add tag...',
    maxTags = 20,
    className,
    disabled = false
  } = props;

  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    } else if (e.key === 'Backspace' && inputValue === '' && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  };

  const addTag = () => {
    const tag = inputValue.trim();
    if (tag && !value.includes(tag) && value.length < maxTags) {
      onChange([...value, tag]);
      setInputValue('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    if (disabled) return;
    onChange(value.filter((tag) => tag !== tagToRemove));
  };

  const handleContainerClick = () => {
    inputRef.current?.focus();
  };

  return (
    <div
      onMouseDown={handleContainerClick}
      className={cn(
        'flex flex-wrap gap-1.5 p-2 min-h-11 border border-border-default rounded-lg bg-background-base cursor-text transition-colors',
        'focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      {value.map((tag) => (
        <Badge
          key={tag}
          variant="secondary"
          className="gap-1 pe-1.5 select-none"
        >
          {tag}
          {!disabled && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.stopPropagation();
                removeTag(tag);
              }}
              className="rounded-full hover:bg-secondary-foreground/20 p-0.5 transition-colors"
            >
              <XIcon className="size-3" weight="bold" />
            </button>
          )}
        </Badge>
      ))}
      <input
        ref={inputRef}
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={addTag}
        placeholder={value.length === 0 ? placeholder : ''}
        disabled={disabled || value.length >= maxTags}
        className={cn(
          'flex-1 min-w-[120px] bg-transparent outline-none text-sm placeholder:text-text-tertiary',
          disabled && 'cursor-not-allowed'
        )}
      />
    </div>
  );
}
