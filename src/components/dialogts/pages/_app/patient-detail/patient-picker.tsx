import { CaretUpDownIcon, MagnifyingGlassIcon, SpinnerIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { PatientPickerItem } from '@/components/dialogts/pages/_app/patient-detail/patient-picker-item';
import { UserAvatar } from '@/components/ui/avatar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { CreateVisitDialogHook } from '@/hooks/pages/_app/patient-detail/create-visit-dialog';
import { usePatientPicker } from '@/hooks/pages/_app/patient-detail/patient-picker';

interface PatientPickerProps {
  createVisitDialog: CreateVisitDialogHook;
}

export function PatientPicker(props: PatientPickerProps) {
  const { t } = useTranslation();
  const { createVisitDialog } = props;
  const selectedPatientId = createVisitDialog.form.watch('patientId');

  const patientPicker = usePatientPicker({
    selectedPatientId,
    onSelect: (patient) => {
      createVisitDialog.form.setValue('patientId', patient.id, {
        shouldValidate: true
      });
    },
    seedPatient: createVisitDialog.seedPatient
  });

  const displayName = patientPicker.displayedPatient
    ? `${patientPicker.displayedPatient.firstName} ${patientPicker.displayedPatient.lastName}`.trim()
    : null;

  return (
    <Popover
      open={patientPicker.isOpen}
      onOpenChange={patientPicker.handleOpenChange}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={patientPicker.isOpen}
          className="flex h-11 w-full items-center justify-between gap-2.5 rounded-md border border-input bg-background px-4 text-start text-base shadow-xs transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {patientPicker.displayedPatient ? (
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <UserAvatar
                name={displayName ?? ''}
                imageUrl={patientPicker.displayedPatient.photoUrl}
                size="xs"
                className="size-6 shrink-0"
              />
              <span className="min-w-0 truncate text-text-primary">
                {displayName}
              </span>
              {patientPicker.displayedPatient.customId && (
                <span className="shrink-0 text-xs text-text-tertiary">
                  {patientPicker.displayedPatient.customId}
                </span>
              )}
            </div>
          ) : (
            <span className="min-w-0 flex-1 text-text-tertiary">
              {t(
                'patientDetail.createVisitDialog.patientPlaceholder',
                'Select a patient'
              )}
            </span>
          )}
          <CaretUpDownIcon
            className="size-5 shrink-0 text-text-tertiary"
            weight="regular"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className="w-[var(--radix-popover-trigger-width)] overflow-hidden p-0"
      >
        <div className="flex items-center gap-2.5 border-b border-border-default px-4 py-3">
          <MagnifyingGlassIcon
            className="size-5 text-text-tertiary"
            weight="regular"
          />
          <input
            ref={patientPicker.searchInputRef}
            type="text"
            value={patientPicker.searchQuery}
            onChange={(e) => patientPicker.setSearchQuery(e.target.value)}
            onKeyDown={patientPicker.handleKeyDown}
            placeholder={t(
              'patientDetail.createVisitDialog.patientPicker.searchPlaceholder',
              'Search patients...'
            )}
            className="flex-1 min-w-0 bg-transparent text-base text-text-primary outline-none placeholder:text-text-tertiary"
          />
        </div>
        <div
          ref={patientPicker.setScrollElement}
          onWheel={(e) => e.stopPropagation()}
          className="max-h-64 overflow-auto overscroll-contain"
        >
          {patientPicker.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-text-secondary">
              <SpinnerIcon className="size-4 animate-spin" />
              <span>{t('common.loading')}</span>
            </div>
          ) : patientPicker.items.length === 0 ? (
            <div className="py-6 text-center text-sm text-text-secondary">
              {patientPicker.searchQuery
                ? t(
                    'patientDetail.createVisitDialog.patientPicker.noResults',
                    'No patients found'
                  )
                : t(
                    'patientDetail.createVisitDialog.patientPicker.empty',
                    'No patients available'
                  )}
            </div>
          ) : (
            <>
              <div
                className="relative w-full"
                style={{
                  height: `${patientPicker.virtualizer.getTotalSize()}px`
                }}
              >
                {patientPicker.virtualizer
                  .getVirtualItems()
                  .map((virtualItem) => {
                    const item = patientPicker.items[virtualItem.index];
                    if (!item) return null;

                    return (
                      <PatientPickerItem
                        key={item.id}
                        patientPicker={patientPicker}
                        item={item}
                        virtualItem={virtualItem}
                      />
                    );
                  })}
              </div>
              {patientPicker.isFetchingNextPage && (
                <div className="flex items-center justify-center gap-2 py-3 text-sm text-text-secondary">
                  <SpinnerIcon className="size-4 animate-spin" />
                  <span>{t('common.loading')}</span>
                </div>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
