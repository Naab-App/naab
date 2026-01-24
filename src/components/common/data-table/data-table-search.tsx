import { useEffect, useRef, useState } from 'react';

import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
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
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placeholder =
    props.placeholder || t('common.dataTable.searchPlaceholder');
  const handleExpand = () => {
    setIsExpanded(true);
  };
  const handleClose = () => {
    setInputValue('');
    props.dataTable.setSearchQuery('');
    props.onSearchChange?.('');
    setIsExpanded(false);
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
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="equal"
                className="size-9 md:size-10"
                onClick={handleExpand}
                aria-label={t('common.tooltips.search')}
              />
            }
          >
            <MagnifyingGlassIcon className="size-4.5 md:size-5" weight="regular" />
          </TooltipTrigger>
          <TooltipContent>{t('common.tooltips.search')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="flex items-center h-9 md:h-10 w-56 md:w-70 bg-background-base border border-border-default rounded-lg overflow-hidden focus-within:border-border-dark">
      <div className="flex items-center justify-center w-9 md:w-10 shrink-0">
        <MagnifyingGlassIcon
          className="size-4 md:size-4.5 text-text-tertiary"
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
        className="flex-1 h-full bg-transparent text-sm md:text-sm text-text-primary placeholder:text-text-tertiary outline-none"
      />
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                className="size-9 md:size-10 rounded-none"
                onClick={handleClose}
                aria-label={t('common.tooltips.close')}
              />
            }
          >
            <XIcon className="size-4 md:size-4 text-text-tertiary" weight="bold" />
          </TooltipTrigger>
          <TooltipContent>{t('common.tooltips.close')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
