import * as React from 'react';
import type {
  MobileTab,
  PickerMobileContentProps
} from '@/@types/common/components/date-time-picker/picker-mobile-content';
import { useTranslation } from 'react-i18next';
import { CalendarPicker } from '@/components/common/date-time-picker/calendar-picker';
import { DurationInput } from '@/components/common/date-time-picker/duration-input';
import { DurationTiles } from '@/components/common/date-time-picker/duration-tiles';
import { MobileTabDateTimeInput } from '@/components/common/date-time-picker/mobile-tab-date-time-input';
import { PickerConflictError } from '@/components/common/date-time-picker/picker-conflict-error';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { cn } from '@/utils/common/cn';

function getInitialMobileTab(includesDate: boolean): MobileTab {
  return includesDate ? 'date' : 'time';
}

export function PickerMobileContent(props: PickerMobileContentProps) {
  const { t } = useTranslation();
  const [mobileActiveTab, setMobileActiveTab] = React.useState<MobileTab>(() =>
    getInitialMobileTab(props.includesDate)
  );

  React.useEffect(() => {
    if (!props.open) return;
    setMobileActiveTab(getInitialMobileTab(props.includesDate));
  }, [props.open, props.includesDate]);

  const mobileTabs = React.useMemo(() => {
    const tabs: { id: MobileTab; label: string }[] = [];
    if (props.includesDate) {
      tabs.push({ id: 'date', label: t('common.dateTimePicker.tabs.date') });
    }
    if (props.includesTime) {
      tabs.push({ id: 'time', label: t('common.dateTimePicker.tabs.time') });
    }
    if (props.showDuration) {
      tabs.push({
        id: 'duration',
        label: t('common.dateTimePicker.tabs.duration')
      });
    }

    return tabs;
  }, [props.includesDate, props.includesTime, props.showDuration, t]);

  return (
    <Drawer open={props.open} onOpenChange={props.onOpenChange}>
      <DrawerContent
        side="bottom"
        showCloseButton={false}
        dir={props.direction}
        className="p-0 rounded-t-2xl max-h-[85dvh]"
      >
        {mobileTabs.length > 1 && (
          <div className="flex border-b border-border-default">
            {mobileTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileActiveTab(tab.id)}
                className={cn(
                  'flex-1 py-3 text-sm font-medium relative',
                  mobileActiveTab === tab.id
                    ? 'text-primary'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                {tab.label}
                {mobileActiveTab === tab.id && (
                  <div className="absolute bottom-0 inset-x-0 h-0.5 bg-primary" />
                )}
              </button>
            ))}
          </div>
        )}
        <div className="overflow-y-auto max-h-[60dvh]">
          {mobileActiveTab === 'date' && props.includesDate && (
            <div className="p-4">
              <MobileTabDateTimeInput
                picker={props}
                showDate={true}
                showTime={false}
                className="mb-4"
              />
              <CalendarPicker
                dateTimePicker={props.dateTimePicker}
                direction={props.direction}
              />
            </div>
          )}
          {mobileActiveTab === 'time' && props.includesTime && (
            <div className="p-4">
              <MobileTabDateTimeInput
                picker={props}
                showDate={false}
                showTime={true}
              />
            </div>
          )}
          {mobileActiveTab === 'duration' && props.showDuration && (
            <div className="p-4">
              <div className="flex items-center gap-3 bg-background-base rounded-lg px-3 py-2 border border-border-default mb-4">
                <DurationInput
                  ref={props.durationInputRef}
                  dateTimePicker={props.dateTimePicker}
                  onPrev={props.handleDurationPrev}
                  onApply={props.handleApply}
                  direction={props.direction}
                />
              </div>
              <DurationTiles
                selectedDuration={props.dateTimePicker.selectedDuration}
                onSelect={props.dateTimePicker.handleDurationSelect}
              />
            </div>
          )}
        </div>
        {props.conflictError && (
          <PickerConflictError error={props.conflictError} />
        )}
        <DrawerFooter>
          <Button
            type="button"
            variant="outline"
            layout="grow"
            onClick={props.handleCancel}
            disabled={props.isChecking}
          >
            {t('common.dateTimePicker.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            layout="grow"
            onClick={props.handleApply}
            disabled={props.isDurationMissing}
            loading={props.isChecking}
          >
            {t('common.dateTimePicker.apply')}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
