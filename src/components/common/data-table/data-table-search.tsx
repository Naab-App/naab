import { useEffect, useRef, useState } from 'react';

import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableSearchProps<TData> {
  dataTable: DataTableHook<TData>;
  placeholder?: string;
  onSearchChange?: (value: string) => void;
}

const DEBOUNCE_MS = 300;

export function DataTableSearch<TData>(props: DataTableSearchProps<TData>) {
  const { t } = useTranslation();
  const [inputValue, setInputValue] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placeholder =
    props.placeholder || t('common.dataTable.searchPlaceholder');

  const handleClear = () => {
    setInputValue('');
    props.dataTable.setSearchQuery('');
    props.onSearchChange?.('');
    wrapperRef.current?.querySelector('input')?.focus();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputValue(value);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      props.dataTable.setSearchQuery(value);
      props.onSearchChange?.(value);
    }, DEBOUNCE_MS);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && inputValue) {
      handleClear();
    }
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return (
    <div ref={wrapperRef} className="w-44 md:w-70">
      <Input
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        prefixIcon={
          <MagnifyingGlassIcon className="size-4 md:size-4.5" weight="regular" />
        }
        suffixIcon={
          inputValue ? (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="equal"
                      className="size-7"
                      onClick={handleClear}
                      aria-label={t('common.tooltips.clear')}
                    />
                  }
                >
                  <XIcon className="size-3.5 text-text-tertiary" weight="bold" />
                </TooltipTrigger>
                <TooltipContent>{t('common.tooltips.clear')}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : undefined
        }
      />
    </div>
  );
}
