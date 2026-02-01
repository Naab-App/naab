import { useEffect, useRef, useState } from 'react';

import type { DataTableAction } from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { ColumnSettingsPopover } from './column-settings-popover';
import { LimitedActionButton } from '@/components/common/limited-action-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useBreakpoint } from '@/hooks/common';
import type { DataTableHook } from '@/hooks/common/data-table';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';
import { cn } from '@/utils/common';

interface DataTableActionBarProps<TData> {
  dataTable: DataTableHook<TData>;
  action?: DataTableAction;
  entriesKey?: string;
  entriesIcon?: Icon;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  customFilter?: React.ReactNode;
  columnSettings?: UseColumnSettingsReturn;
}

const DEBOUNCE_MS = 300;

export function DataTableActionBar<TData>(
  props: DataTableActionBarProps<TData>
) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const entriesKey = props.entriesKey || 'common.dataTable.entries';
  const EntriesIcon = props.entriesIcon;
  const placeholder =
    props.searchPlaceholder || t('common.dataTable.searchPlaceholder');

  const handleToggleSearch = () => {
    if (isSearchOpen) {
      handleCloseSearch();
    } else {
      setIsSearchOpen(true);
    }
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setInputValue('');
    props.dataTable.setSearchQuery('');
    props.onSearchChange?.('');
  };

  const handleClearSearch = () => {
    setInputValue('');
    props.dataTable.setSearchQuery('');
    props.onSearchChange?.('');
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
      handleCloseSearch();
    }
  };

  useEffect(() => {
    if (isSearchOpen) {
      inputRef.current?.focus();
    }
  }, [isSearchOpen]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const mobileSearchButton = (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <Button
            variant="secondary"
            size="equal"
            className="size-9"
            onClick={handleToggleSearch}
            aria-label={t('common.dataTable.search')}
          >
            <MagnifyingGlassIcon weight="regular" className="size-4.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t('common.dataTable.search')}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  const desktopSearchInput = (
    <div className="w-70">
      <Input
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        prefixIcon={
          <MagnifyingGlassIcon className="size-4.5" weight="regular" />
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
                      onClick={handleClearSearch}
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

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-row items-center justify-between gap-2 md:gap-3">
        <div className="flex items-center gap-2 md:gap-3">
          {EntriesIcon && (
            <div className="bg-background-elevated size-9 md:size-10 flex items-center justify-center rounded-lg shrink-0">
              <EntriesIcon
                className="size-5 md:size-6 text-text-secondary"
                weight="bold"
              />
            </div>
          )}
          <div className="flex items-center gap-x-1.5 text-sm md:text-sm text-text-tertiary">
            <p className="text-lg md:text-2xl font-semibold text-text-primary">
              {props.dataTable.totalRows}
            </p>
            <p className="mt-0.5">
              {t(entriesKey, { count: props.dataTable.totalRows })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
          {isMobile ? mobileSearchButton : desktopSearchInput}
          {props.customFilter}
          {/* {props.columnSettings && (
            <ColumnSettingsPopover columnSettings={props.columnSettings} />
          )} */}
          {props.action && <LimitedActionButton action={props.action} />}
        </div>
      </div>

      {isMobile && (
        <div
          className={cn(
            'grid transition-all duration-200 ease-in-out',
            isSearchOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
          )}
        >
          <div className="overflow-hidden">
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              prefixIcon={
                <MagnifyingGlassIcon className="size-4" weight="regular" />
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
