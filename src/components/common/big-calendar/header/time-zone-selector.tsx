import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TimeZoneRow } from '@/components/common/big-calendar/header/time-zone-row';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { cn } from '@/utils/common/cn';
import {
  type TimeZoneOption,
  getTimeZoneOptions
} from '@/utils/common/time-zone';

interface TimeZoneSelectorProps {
  value: string;
  onChange: (timeZone: string) => void;
}

interface TimeZoneGroup {
  offsetLabel: string;
  options: TimeZoneOption[];
}

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function TimeZoneSelector(props: TimeZoneSelectorProps) {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(
    null
  );
  const optionsContainerRef = useRef<HTMLDivElement>(null);
  const isArabic = i18n.language.startsWith('ar');
  const locale = isArabic ? 'ar-EG' : 'en-US';

  const options = useMemo(() => getTimeZoneOptions({ locale }), [locale]);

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

  const handleRowHover = (target: HTMLButtonElement) => {
    const container = optionsContainerRef.current;
    if (!container) return;
    const itemRect = target.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    setHighlightRect({
      top: itemRect.top - containerRect.top + container.scrollTop,
      left: itemRect.left - containerRect.left + container.scrollLeft,
      width: itemRect.width,
      height: itemRect.height
    });
  };

  const handleSelect = (timeZone: string) => {
    props.onChange(timeZone);
    setIsOpen(false);
    setQuery('');
    setHighlightRect(null);
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen) => {
        setIsOpen(nextOpen);
        if (!nextOpen) {
          setQuery('');
          setHighlightRect(null);
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="h-full w-full rounded-none p-0 text-sm font-medium text-text-secondary"
          aria-label={t('bigCalendar.timeZone.selectorLabel')}
        >
          {triggerLabel}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-[min(72rem,calc(100vw-1.5rem))] max-w-[min(72rem,calc(100vw-1.5rem))] p-0"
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
          <div
            ref={optionsContainerRef}
            className="relative p-1"
            onMouseLeave={() => setHighlightRect(null)}
          >
            <AnimatePresence>
              {highlightRect && (
                <motion.div
                  key="time-zone-highlight"
                  className="pointer-events-none absolute z-0 rounded-sm bg-secondary"
                  initial={false}
                  animate={{
                    x: highlightRect.left,
                    y: highlightRect.top,
                    width: highlightRect.width,
                    height: highlightRect.height,
                    opacity: 1
                  }}
                  exit={{ opacity: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 25,
                    mass: 1,
                    opacity: { duration: 0.15 }
                  }}
                  style={{
                    top: 0,
                    left: 0
                  }}
                />
              )}
            </AnimatePresence>
            {groupedOptions.length > 0 ? (
              groupedOptions.map((group, groupIndex) => (
                <div
                  key={group.offsetLabel}
                  className={cn(
                    groupIndex > 0 && 'border-t border-border-default'
                  )}
                >
                  {group.options.map((option) => (
                    <TimeZoneRow
                      key={option.value}
                      option={option}
                      isSelected={option.value === props.value}
                      onSelect={handleSelect}
                      isArabic={isArabic}
                      onHover={handleRowHover}
                    />
                  ))}
                </div>
              ))
            ) : (
              <div className="px-3 py-5 text-center text-sm text-text-tertiary">
                {t('bigCalendar.timeZone.noResults')}
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
