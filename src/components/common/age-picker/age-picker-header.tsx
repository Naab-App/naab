import * as React from 'react';
import type { FlexibleParseResult } from '@/schemas/common/date-time-picker';
import { useTranslation } from 'react-i18next';
import type { AgePickerResultHook } from '@/hooks/common/age-picker';
import { cn } from '@/utils/common/cn';

type AgePickerHeaderSegment = 'monthDay' | 'year';

interface AgePickerHeaderProps {
  agePicker: AgePickerResultHook;
  segment: AgePickerHeaderSegment;
  onApply?: () => void;
  forceTextStart?: boolean;
}

interface EditableSegmentFieldProps {
  value: string;
  placeholder: string;
  onInput: (input: string) => FlexibleParseResult;
  onApply?: () => void;
  inputMode: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  direction?: 'ltr' | 'rtl';
  forceTextStart?: boolean;
  segmentInvalid?: boolean;
}

function EditableSegmentField(props: EditableSegmentFieldProps) {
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
      inputMode={props.inputMode}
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
        if (!isEditing) {
          beginEditing();
        }
      }}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      placeholder={props.placeholder}
      data-invalid={props.segmentInvalid}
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
  const isYear = props.segment === 'year';

  return (
    <div className="flex flex-col gap-1 w-full">
      <div
        className={cn(
          'flex items-center bg-background-base rounded-lg px-3 py-2 border transition-colors duration-150',
          'border-border-default hover:border-border-dark focus-within:border-border-dark'
        )}
      >
        <EditableSegmentField
          value={
            isYear
              ? props.agePicker.yearDisplay
              : props.agePicker.monthDayDisplay
          }
          placeholder={t(
            isYear
              ? 'common.agePicker.yearPlaceholder'
              : 'common.agePicker.monthDayPlaceholder'
          )}
          onInput={
            isYear
              ? props.agePicker.handleFlexibleYearInput
              : props.agePicker.handleFlexibleMonthDayInput
          }
          onApply={props.onApply}
          inputMode={isYear ? 'numeric' : 'text'}
          segmentInvalid={false}
          direction={direction}
          forceTextStart={props.forceTextStart}
        />
      </div>
    </div>
  );
}
