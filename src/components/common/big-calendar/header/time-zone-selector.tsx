import { useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { cn } from '@/utils/common';
import { getTimeZoneOptions, type TimeZoneOption } from '@/utils/common/time-zone';

interface TimeZoneSelectorProps {
  value: string;
  onChange: (timeZone: string) => void;
}

interface TimeZoneGroup {
  offsetLabel: string;
  options: TimeZoneOption[];
}

function TimeZoneRow(props: {
  option: TimeZoneOption;
  isSelected: boolean;
  onSelect: (timeZone: string) => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        'grid w-full grid-cols-[7.25rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 px-3 py-2 text-start text-sm transition-colors',
        'hover:bg-secondary active:bg-secondary-active',
        props.isSelected && 'bg-secondary font-medium'
      )}
      onClick={() => props.onSelect(props.option.value)}
    >
      <span className="shrink-0 text-sm text-text-primary tabular-nums">
        {props.option.offsetLabel}
      </span>
      <span className="min-w-0 truncate text-text-primary">
        {props.option.longName}
      </span>
      <span className="min-w-0 truncate text-text-secondary">
        {props.option.city}
      </span>
    </button>
  );
}

export function TimeZoneSelector(props: TimeZoneSelectorProps) {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const locale = i18n.language === 'ar' ? 'ar-EG' : 'en-US';

  const options = useMemo(
    () => getTimeZoneOptions({ locale }),
    [locale]
  );

  const selectedOption = useMemo(
    () => options.find((option) => option.value === props.value),
    [options, props.value]
  );

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return options;
    return options.filter((option) =>
      option.searchLabel.includes(normalizedQuery)
    );
  }, [options, query]);

  const groupedOptions = useMemo(() => {
    const result: TimeZoneGroup[] = [];
    for (const option of filteredOptions) {
      const currentGroup = result[result.length - 1];
      if (!currentGroup || currentGroup.offsetLabel !== option.offsetLabel) {
        result.push({
          offsetLabel: option.offsetLabel,
          options: [option]
        });
      } else {
        currentGroup.options.push(option);
      }
    }
    return result;
  }, [filteredOptions]);

  const triggerLabel = selectedOption?.compactOffsetLabel ?? props.value;

  const handleSelect = (timeZone: string) => {
    props.onChange(timeZone);
    setIsOpen(false);
    setQuery('');
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen) => {
        setIsOpen(nextOpen);
        if (!nextOpen) setQuery('');
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-sm font-medium text-text-secondary"
          aria-label={t('bigCalendar.timeZone.selectorLabel')}
        >
          {triggerLabel}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-[min(56rem,calc(100vw-1.5rem))] max-w-[min(56rem,calc(100vw-1.5rem))] p-0"
      >
        <div className="border-b p-3">
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('bigCalendar.timeZone.searchPlaceholder')}
            className="h-9 w-full rounded-md border border-border-default bg-background-surface px-3 text-sm text-text-primary outline-none focus-visible:ring-1 focus-visible:ring-ring placeholder:text-text-tertiary"
          />
        </div>

        <div className="max-h-[min(28rem,70vh)] overflow-y-auto">
          {groupedOptions.length > 0 ? (
            groupedOptions.map((group, groupIndex) => (
              <div
                key={group.offsetLabel}
                className={cn(
                  'border-border-default',
                  groupIndex > 0 && 'border-t'
                )}
              >
                <div className="px-3 py-1.5 text-xs font-medium text-text-tertiary">
                  {group.offsetLabel}
                </div>
                {group.options.map((option, optionIndex) => (
                  <div
                    key={option.value}
                    className={cn(optionIndex > 0 && 'border-t border-border-default/70')}
                  >
                    <TimeZoneRow
                      option={option}
                      isSelected={option.value === props.value}
                      onSelect={handleSelect}
                    />
                  </div>
                ))}
              </div>
            ))
          ) : (
            <div className="px-3 py-5 text-center text-sm text-text-tertiary">
              {t('bigCalendar.timeZone.noResults')}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
