import { useEffect, useRef, useState } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useDebouncer } from '@tanstack/react-pacer';
import { useTranslation } from 'react-i18next';
import { ColumnSettingsPopover } from '@/components/common/data-table/column-settings-popover';
import { LimitedActionButton } from '@/components/common/limited-action-button';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import type { DataTableHook } from '@/hooks/common/data-table';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';
import { cn } from '@/utils/common/cn';

const DEBOUNCE_MS = 300;

interface DataTableActionBarProps<TData> {
  dataTable: DataTableHook<TData>;
  action?: DataTableAction;
  customFilter?: React.ReactNode;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  columnSettings?: UseColumnSettingsReturn;
}

export function DataTableActionBar<TData>(
  props: DataTableActionBarProps<TData>
) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncer = useDebouncer(
    (value: string) => {
      props.dataTable.setSearchQuery(value);
      props.onSearchChange?.(value);
    },
    { wait: DEBOUNCE_MS },
    () => null
  );

  const placeholder =
    props.searchPlaceholder ?? t('common.dataTable.searchPlaceholder');

  const handleToggleSearch = () => {
    if (isSearchOpen) {
      debouncer.cancel();
      setIsSearchOpen(false);
      setInputValue('');
      props.dataTable.setSearchQuery('');
      props.onSearchChange?.('');
    } else {
      setIsSearchOpen(true);
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputValue(value);
    debouncer.maybeExecute(value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && isMobile && isSearchOpen) {
      handleToggleSearch();
    }
  };

  useEffect(() => {
    if (isMobile && isSearchOpen) {
      inputRef.current?.focus();
    }
  }, [isMobile, isSearchOpen]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 md:gap-3">
        {!isMobile || isSearchOpen ? (
          <Input
            ref={isMobile && isSearchOpen ? inputRef : undefined}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            size="lg"
            prefixIcon={
              <MagnifyingGlassIcon
                className="size-4 text-text-secondary"
                weight="regular"
              />
            }
            placeholder={placeholder}
            className={cn('min-w-0 flex-1', !isMobile && 'max-w-70')}
          />
        ) : (
          <IconButton
            variant="secondary"
            size="iconMd"
            icon={MagnifyingGlassIcon}
            iconProps={{ weight: 'regular', className: 'size-4.5' }}
            tooltip={t('common.dataTable.search')}
            onClick={handleToggleSearch}
          />
        )}
        {props.customFilter}
        {props.columnSettings && (
          <ColumnSettingsPopover columnSettings={props.columnSettings} />
        )}
        {props.action && <LimitedActionButton action={props.action} />}
      </div>
    </div>
  );
}
