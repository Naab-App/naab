import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PlusCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList
} from '@/components/ui/combobox';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/use-debounce';

interface CreatableComboboxProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  size?: 'sm' | 'default';
  className?: string;
  onSearchQueryChange?: (query: string) => void;
  searchDebounceMs?: number;
  disableClientFiltering?: boolean;
}

export function CreatableCombobox(props: CreatableComboboxProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState(props.value);
  const ignoreNextChangeRef = useRef(false);
  const onSearchQueryChange = props.onSearchQueryChange;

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
  const optionsWithCreate = useMemo(
    () => (showCreate ? [...props.options, trimmed] : props.options),
    [props.options, showCreate, trimmed]
  );
  const disableClientFiltering =
    props.disableClientFiltering ?? Boolean(props.onSearchQueryChange);
  const debouncedQuery = useDebounce(
    trimmed,
    props.searchDebounceMs ?? SEARCH_INPUT_DEBOUNCE_MS
  );

  useEffect(() => {
    onSearchQueryChange?.(debouncedQuery);
  }, [debouncedQuery, onSearchQueryChange]);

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
      items={optionsWithCreate}
      filter={disableClientFiltering ? null : undefined}
      value={props.value || null}
      onValueChange={handleValueChange}
      inputValue={query}
      onInputValueChange={handleInputValueChange}
    >
      <ComboboxInput
        placeholder={props.placeholder}
        disabled={props.disabled}
        size={props.size}
        showTrigger
        className={props.className}
        onBlur={handleBlur}
      />
      <ComboboxContent>
        <ComboboxList>
          {(item) => {
            const option = String(item);
            const isCreateOption = showCreate && option === trimmed;

            return (
              <ComboboxItem
                key={isCreateOption ? `create:${option}` : option}
                value={option}
              >
                {isCreateOption && (
                  <PlusCircleIcon size={16} weight="regular" />
                )}
                {isCreateOption
                  ? t('common.createValue', { value: option })
                  : option}
              </ComboboxItem>
            );
          }}
        </ComboboxList>
        <ComboboxEmpty>{t('common.noResults')}</ComboboxEmpty>
      </ComboboxContent>
    </Combobox>
  );
}
