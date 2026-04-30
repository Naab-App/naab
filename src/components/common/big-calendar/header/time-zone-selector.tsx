import { useTranslation } from 'react-i18next';
import { TimeZoneRow } from '@/components/common/big-calendar/header/time-zone-row';
import {
  FloatingListHighlightItem,
  FloatingListHighlightLayer
} from '@/components/common/floating-list-highlight';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useTimeZoneSelector } from '@/hooks/common/time-zone-selector';
import { cn } from '@/utils/common/cn';

interface TimeZoneSelectorProps {
  value: string;
  onChange: (timeZone: string) => void;
}

export function TimeZoneSelector(props: TimeZoneSelectorProps) {
  const { t } = useTranslation();
  const timeZoneSelector = useTimeZoneSelector({
    value: props.value,
    onChange: props.onChange
  });

  return (
    <Popover
      open={timeZoneSelector.isOpen}
      onOpenChange={timeZoneSelector.handleOpenChange}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="h-full min-h-0 w-full min-w-0 rounded-none p-0 text-sm font-medium text-text-secondary truncate"
          onKeyDown={timeZoneSelector.handleKeyDown}
        >
          {timeZoneSelector.triggerLabel}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className="flex max-h-(--radix-popover-content-available-height) flex-col overflow-hidden sm:w-[min(84rem,calc(100vw-1.5rem))] p-0"
        onKeyDown={timeZoneSelector.handleKeyDown}
      >
        <div className="shrink-0 border-b p-3">
          <input
            ref={timeZoneSelector.searchInputRef}
            type="text"
            value={timeZoneSelector.query}
            onChange={(event) => timeZoneSelector.setQuery(event.target.value)}
            onKeyDown={timeZoneSelector.handleKeyDown}
            placeholder={t('bigCalendar.timeZone.searchPlaceholder')}
            className="h-9 w-full rounded-md border border-border-default bg-background-surface px-3 text-sm text-text-primary outline-none focus-visible:ring-1 focus-visible:ring-ring placeholder:text-text-tertiary"
          />
        </div>
        <div
          ref={timeZoneSelector.setScrollElement}
          onWheel={(e) => e.stopPropagation()}
          className="relative isolate max-h-[min(28rem,70vh)] min-h-0 flex-1 scroll-py-1 overflow-y-auto overscroll-contain p-1"
        >
          <FloatingListHighlightLayer
            motionKey="time-zone-highlight"
            slab={timeZoneSelector.slabHighlight}
          >
            {timeZoneSelector.recentOptions.length > 0 && (
              <div className="mb-1 border-b border-border-default pb-1">
                <div className="px-3 py-1.5 text-xs font-medium text-text-tertiary">
                  {t('bigCalendar.timeZone.recent')}
                </div>
                {timeZoneSelector.recentOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={cn(
                      'grid w-full items-center gap-2 rounded-sm px-3 py-2 text-start text-sm text-text-secondary transition-colors duration-150 hover:bg-secondary hover:text-secondary-foreground active:bg-secondary-active',
                      timeZoneSelector.isArabic
                        ? 'grid-cols-[7.25rem_minmax(0,1fr)]'
                        : 'grid-cols-[7.25rem_minmax(0,1fr)_minmax(0,1fr)]',
                      option.value === props.value &&
                        'font-medium text-text-primary'
                    )}
                    onClick={() => timeZoneSelector.handleSelect(option.value)}
                  >
                    <span className="shrink-0 text-sm tabular-nums text-inherit">
                      {option.offsetLabel}
                    </span>
                    <TruncateText className="text-inherit">
                      {option.longName}
                    </TruncateText>
                    {!timeZoneSelector.isArabic && (
                      <TruncateText className="text-inherit">
                        {option.city}
                      </TruncateText>
                    )}
                  </button>
                ))}
              </div>
            )}
            {timeZoneSelector.flatItems.length > 0 ? (
              <div
                className="relative w-full"
                style={{
                  height: `${timeZoneSelector.virtualizer.getTotalSize()}px`
                }}
              >
                {timeZoneSelector.virtualizer
                  .getVirtualItems()
                  .map((virtualItem) => {
                    const item = timeZoneSelector.flatItems[virtualItem.index];
                    if (!item) return null;

                    if (item.type === 'header') {
                      return (
                        <div
                          key={`header-${item.offsetLabel}`}
                          className={cn(
                            'absolute start-0 top-0 w-full',
                            virtualItem.index > 0 &&
                              'border-t border-border-default'
                          )}
                          style={{
                            height: `${virtualItem.size}px`,
                            transform: `translateY(${virtualItem.start}px)`
                          }}
                        />
                      );
                    }

                    const optionIndex = timeZoneSelector.optionIndexByValue.get(
                      item.option.value
                    );
                    if (optionIndex == null) {
                      return null;
                    }

                    return (
                      <FloatingListHighlightItem
                        key={item.option.value}
                        asChild
                        itemKey={item.option.value}
                        onRequestHighlight={() => {
                          timeZoneSelector.requestHighlightForIndex(
                            optionIndex
                          );
                        }}
                      >
                        {() => (
                          <TimeZoneRow
                            option={item.option}
                            isSelected={item.option.value === props.value}
                            isHighlighted={
                              timeZoneSelector.highlightedIndex === optionIndex
                            }
                            isArabic={timeZoneSelector.isArabic}
                            onSelect={timeZoneSelector.handleSelect}
                            style={{
                              height: `${virtualItem.size}px`,
                              transform: `translateY(${virtualItem.start}px)`
                            }}
                          />
                        )}
                      </FloatingListHighlightItem>
                    );
                  })}
              </div>
            ) : (
              <div className="px-3 py-5 text-center text-sm text-text-tertiary">
                {t('bigCalendar.timeZone.noResults')}
              </div>
            )}
          </FloatingListHighlightLayer>
        </div>
      </PopoverContent>
    </Popover>
  );
}
