import { useRef, useState } from 'react';
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useDebouncer } from '@tanstack/react-pacer';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import type { DataTableHook } from '@/hooks/common/data-table';
import { useMouseImmediatePress } from '@/hooks/common/use-mouse-immediate-press';

interface DataTableSearchProps<TData> {
  dataTable: DataTableHook<TData>;
  placeholder?: string;
  onSearchChange?: (value: string) => void;
}

export function DataTableSearch<TData>(props: DataTableSearchProps<TData>) {
  const { t } = useTranslation();
  const [inputValue, setInputValue] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchDebouncer = useDebouncer(
    (value: string) => {
      props.dataTable.setSearchQuery(value);
      props.onSearchChange?.(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
    () => null
  );
  const placeholder =
    props.placeholder || t('common.dataTable.searchPlaceholder');

  const handleClear = () => {
    searchDebouncer.cancel();
    setInputValue('');
    props.dataTable.setSearchQuery('');
    props.onSearchChange?.('');
    wrapperRef.current?.querySelector('input')?.focus();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputValue(value);
    searchDebouncer.maybeExecute(value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && inputValue) {
      handleClear();
    }
  };

  const mouseImmediatePress = useMouseImmediatePress();
  const clearPress = mouseImmediatePress.bindPress((_event) => handleClear());

  return (
    <div ref={wrapperRef} className="w-44 md:w-70">
      <Input
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        prefixIcon={
          <MagnifyingGlassIcon
            className="size-4 md:size-4.5"
            weight="regular"
          />
        }
        suffixIcon={
          inputValue ? (
            <IconButton
              variant="ghost"
              size="iconXs"
              icon={XIcon}
              iconProps={{
                className: 'size-3.5 text-text-tertiary',
                weight: 'bold'
              }}
              tooltip={t('common.tooltips.clear')}
              onPointerDown={clearPress.onPointerDown}
              onPointerUp={clearPress.onPointerUp}
              onPointerCancel={clearPress.onPointerCancel}
              onClick={clearPress.onClick}
            />
          ) : undefined
        }
      />
    </div>
  );
}
