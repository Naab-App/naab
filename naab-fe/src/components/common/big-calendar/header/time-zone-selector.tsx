import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { useTimeZoneSelector } from '@/hooks/common/time-zone-selector';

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
    <Combobox
      open={timeZoneSelector.isOpen}
      onOpenChange={timeZoneSelector.handleOpenChange}
      items={timeZoneSelector.options}
      value={props.value}
      onValueChange={timeZoneSelector.handleSelect}
      getItemValue={(option) => option.value}
      getItemLabel={(option) => option.longName}
      getItemSearchValue={(option) => option.searchLabel}
      filterItems={false}
      align="start"
      sideOffset={8}
      matchTriggerWidth={false}
      contentClassName="w-[calc(100vw-1.5rem)] max-w-[calc(100vw-1.5rem)] sm:w-[440px]"
      listClassName="max-h-[min(28rem,70vh)] p-1"
      itemClassName="grid grid-cols-[7.25rem_minmax(0,1fr)] gap-2 px-3 py-2"
      motionKey="time-zone-highlight"
      search={{
        value: timeZoneSelector.query,
        onValueChange: timeZoneSelector.setQuery,
        placeholder: t('bigCalendar.timeZone.searchPlaceholder'),
        autoFocus: true,
        containerClassName: 'p-3',
        inputClassName:
          'h-9 rounded-md border border-border-default bg-background-surface px-3 focus-visible:ring-1 focus-visible:ring-ring'
      }}
      noResultsLabel={
        timeZoneSelector.query.trim()
          ? t('common.dataTable.criteriaEmptyDescription')
          : t('bigCalendar.timeZone.noResults')
      }
      renderTrigger={() => (
        <Button
          variant="ghost"
          className="h-full min-h-0 w-full min-w-0 rounded-none p-0 text-sm font-medium text-text-secondary"
        >
          <TruncateText className="min-w-0 text-inherit">
            {timeZoneSelector.triggerLabel}
          </TruncateText>
        </Button>
      )}
      renderOption={(option) => (
        <>
          <span className="shrink-0 text-sm text-inherit tabular-nums">
            {option.offsetLabel}
          </span>
          <TruncateText className="text-inherit">
            {option.longName}
          </TruncateText>
        </>
      )}
    />
  );
}
