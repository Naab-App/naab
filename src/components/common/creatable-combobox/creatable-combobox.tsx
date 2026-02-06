import { PlusCircleIcon } from '@phosphor-icons/react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList
} from '@/components/ui/combobox';

interface CreatableComboboxProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function CreatableCombobox(props: CreatableComboboxProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState(props.value);
  const ignoreNextChangeRef = useRef(false);

  useLayoutEffect(() => {
    setQuery(props.value);
  }, [props.value]);

  const trimmed = query.trim();
  const lowered = trimmed.toLowerCase();

  const exactExists = useMemo(
    () => props.options.some((opt) => opt.toLowerCase() === lowered),
    [props.options, lowered]
  );

  const showCreate = trimmed.length > 0 && !exactExists;

  const handleValueChange = (newValue: string | null) => {
    const val = newValue ?? '';
    props.onChange(val);
    setQuery(val);
    ignoreNextChangeRef.current = true;
    queueMicrotask(() => {
      ignoreNextChangeRef.current = false;
    });
  };

  const handleInputValueChange = (newInputValue: string) => {
    if (ignoreNextChangeRef.current) return;
    setQuery(newInputValue);
  };

  const handleBlur = () => {
    if (trimmed !== props.value) {
      props.onChange(trimmed);
      ignoreNextChangeRef.current = true;
      queueMicrotask(() => {
        ignoreNextChangeRef.current = false;
      });
    }
  };

  return (
    <Combobox
      value={props.value || null}
      onValueChange={handleValueChange}
      inputValue={query}
      onInputValueChange={handleInputValueChange}
    >
      <ComboboxInput
        placeholder={props.placeholder}
        disabled={props.disabled}
        showTrigger
        showClear={!!query}
        className={props.className}
        onBlur={handleBlur}
      />
      <ComboboxContent>
        <ComboboxList>
          {props.options.map((option) => (
            <ComboboxItem key={option} value={option}>
              {option}
            </ComboboxItem>
          ))}
          {showCreate && (
            <ComboboxItem
              key={`create:${trimmed}`}
              value={trimmed}
            >
              <PlusCircleIcon size={16} weight="regular" />
              {t('common.createValue', { value: trimmed })}
            </ComboboxItem>
          )}
        </ComboboxList>
        <ComboboxEmpty>{t('common.noResults')}</ComboboxEmpty>
      </ComboboxContent>
    </Combobox>
  );
}
