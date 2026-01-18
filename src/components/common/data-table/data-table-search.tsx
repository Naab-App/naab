import { useEffect, useRef, useState } from 'react';

import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableSearchProps<TData> {
  dataTable: DataTableHook<TData>;
  placeholder?: string;
  onSearchChange?: (value: string) => void;
}

interface DataTableSearchComponentProps<TData> {
  props: DataTableSearchProps<TData>;
}

const DEBOUNCE_MS = 300;

export function DataTableSearch<TData>(
  props: DataTableSearchComponentProps<TData>
) {
  const { t } = useTranslation();
  const searchProps = props.props;
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placeholder =
    searchProps.placeholder || t('common.dataTable.searchPlaceholder');

  const handleExpand = () => {
    setIsExpanded(true);
  };

  const handleClose = () => {
    setInputValue('');
    searchProps.dataTable.setSearchQuery('');
    searchProps.onSearchChange?.('');
    setIsExpanded(false);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputValue(value);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      searchProps.dataTable.setSearchQuery(value);
      searchProps.onSearchChange?.(value);
    }, DEBOUNCE_MS);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      handleClose();
    }
  };

  useEffect(() => {
    if (isExpanded && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isExpanded]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  if (!isExpanded) {
    return (
      <Button
        variant="outline"
        size="equal"
        className="size-10"
        onClick={handleExpand}
        aria-label={placeholder}
      >
        <MagnifyingGlassIcon className="size-5" weight="regular" />
      </Button>
    );
  }

  return (
    <div className="flex items-center h-10 w-70 bg-background-base border border-border-default rounded-lg overflow-hidden focus-within:border-border-dark">
      <div className="flex items-center justify-center w-10 shrink-0">
        <MagnifyingGlassIcon
          className="size-4.5 text-text-tertiary"
          weight="regular"
        />
      </div>
      <input
        ref={inputRef}
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="flex-1 h-full bg-transparent text-sm text-text-primary placeholder:text-text-tertiary outline-none"
      />
      <Button
        variant="ghost"
        size="equal"
        className="size-10 rounded-none"
        onClick={handleClose}
      >
        <XIcon className="size-4 text-text-tertiary" weight="bold" />
      </Button>
    </div>
  );
}
