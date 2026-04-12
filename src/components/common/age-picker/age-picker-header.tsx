import * as React from 'react';
import { useTranslation } from 'react-i18next';
import type { FlexibleParseResult } from '@/schemas/common/date-time-picker';
import type { UseAgePickerReturn } from '@/hooks/common/use-age-picker';
import { cn } from '@/utils/common/cn';

interface AgePickerHeaderProps {
  agePicker: UseAgePickerReturn;
  onActiveSegmentChange: (segment: 'year' | 'monthDay') => void;
  forceTextStart?: boolean;
}

function YearField(props: {
  value: string;
  placeholder: string;
  onInput: (input: string) => FlexibleParseResult;
  onApply?: () => void;
  onFocus: () => void;
  direction?: 'ltr' | 'rtl';
  forceTextStart?: boolean;
}) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  function beginEditing() {
    setIsEditing(true);
    setEditValue(props.value);
  }

  React.useEffect(() => {
    if (isEditing && inputRef.current) {
      if (document.activeElement !== inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }
  }, [isEditing]);

  React.useEffect(() => {
    if (isEditing) {
      setEditValue(props.value);
    }
  }, [props.value, isEditing]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = editValue.trim();
      if (!trimmed) {
        setIsEditing(false);

        return;
      }
      const result = props.onInput(trimmed);
      if (!result.ok) return;
      if ('changed' in result && result.changed) return;
      props.onApply?.();
      setIsEditing(false);
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  const processInput = () => {
    const trimmed = editValue.trim();
    if (trimmed) {
      void props.onInput(trimmed);
    }
    setIsEditing(false);
  };

  const handleBlur = () => {
    if (editValue.trim()) {
      processInput();
    } else {
      setIsEditing(false);
    }
  };

  const isRtl = props.direction === 'rtl';
  const textAlignment = props.forceTextStart
    ? 'text-start'
    : isRtl
      ? 'text-end'
      : 'text-start';

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      spellCheck={false}
      readOnly={!isEditing}
      value={isEditing ? editValue : props.value}
      onChange={(e) => {
        if (isEditing) {
          setEditValue(e.target.value);
        }
      }}
      onFocus={() => {
        props.onFocus();
        if (!isEditing) {
          beginEditing();
        }
      }}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      placeholder={props.placeholder}
      aria-invalid={false}
      className={cn(
        'min-w-0 w-full bg-transparent border-none outline-none text-sm text-foreground',
        'placeholder:text-muted-foreground',
        textAlignment
      )}
    />
  );
}

function MonthDayField(props: {
  value: string;
  placeholder: string;
  onInput: (input: string) => FlexibleParseResult;
  onApply?: () => void;
  onFocus: () => void;
  direction?: 'ltr' | 'rtl';
  forceTextStart?: boolean;
}) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  function beginEditing() {
    setIsEditing(true);
    setEditValue(props.value);
  }

  React.useEffect(() => {
    if (isEditing && inputRef.current) {
      if (document.activeElement !== inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }
  }, [isEditing]);

  React.useEffect(() => {
    if (isEditing) {
      setEditValue(props.value);
    }
  }, [props.value, isEditing]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = editValue.trim();
      if (!trimmed) {
        setIsEditing(false);

        return;
      }
      const result = props.onInput(trimmed);
      if (!result.ok) return;
      if ('changed' in result && result.changed) return;
      props.onApply?.();
      setIsEditing(false);
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  const processInput = () => {
    const trimmed = editValue.trim();
    if (trimmed) {
      void props.onInput(trimmed);
    }
    setIsEditing(false);
  };

  const handleBlur = () => {
    if (editValue.trim()) {
      processInput();
    } else {
      setIsEditing(false);
    }
  };

  const isRtl = props.direction === 'rtl';
  const textAlignment = props.forceTextStart
    ? 'text-start'
    : isRtl
      ? 'text-end'
      : 'text-start';

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="text"
      autoComplete="off"
      spellCheck={false}
      readOnly={!isEditing}
      value={isEditing ? editValue : props.value}
      onChange={(e) => {
        if (isEditing) {
          setEditValue(e.target.value);
        }
      }}
      onFocus={() => {
        props.onFocus();
        if (!isEditing) {
          beginEditing();
        }
      }}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      placeholder={props.placeholder}
      className={cn(
        'min-w-0 w-full bg-transparent border-none outline-none text-sm text-foreground',
        'placeholder:text-muted-foreground',
        textAlignment
      )}
    />
  );
}

export function AgePickerHeader(props: AgePickerHeaderProps) {
  const { t, i18n } = useTranslation();
  const direction = i18n.dir() as 'ltr' | 'rtl';

  return (
    <div className="flex flex-col gap-1 w-full">
      <div
        className={cn(
          'flex items-center gap-0 bg-background-base rounded-lg px-2 py-2 border transition-colors duration-150',
          'border-border-default hover:border-border-dark focus-within:border-border-dark'
        )}
      >
        <div className="min-w-0 flex-1 basis-0 px-1.5">
          <MonthDayField
            value={props.agePicker.monthDayDisplay}
            placeholder={t('common.agePicker.monthDayPlaceholder')}
            onInput={props.agePicker.handleFlexibleMonthDayInput}
            onFocus={() => props.onActiveSegmentChange('monthDay')}
            direction={direction}
            forceTextStart={props.forceTextStart}
          />
        </div>
        <div
          className="w-px shrink-0 self-stretch min-h-[2.25rem] bg-border"
          aria-hidden
        />
        <div className="min-w-0 flex-1 basis-0 px-1.5">
          <YearField
            value={props.agePicker.yearDisplay}
            placeholder={t('common.agePicker.yearPlaceholder')}
            onInput={props.agePicker.handleFlexibleYearInput}
            onFocus={() => props.onActiveSegmentChange('year')}
            direction={direction}
            forceTextStart={props.forceTextStart}
          />
        </div>
      </div>
    </div>
  );
}
