import {
  CaretDownIcon,
  MagnifyingGlassIcon,
  SpinnerIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { PatientPickerItem } from '@/components/dialogts/pages/_app/patient-detail/patient-picker-item';
import { UserAvatar } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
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

  const displayName = patientPicker.displayedPatient?.fullName ?? null;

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
          className="flex h-10 w-full items-center justify-between gap-x-3 rounded-lg border border-border-default bg-background-base px-3 text-start transition-all duration-200 outline-none focus-visible:ring-0.4 cursor-pointer overflow-hidden"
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
            </div>
          ) : (
            <span className="min-w-0 flex-1 text-text-tertiary">
              {t(
                'patientDetail.createVisitDialog.patientPlaceholder',
                'Select a patient'
              )}
            </span>
          )}
          <CaretDownIcon
            className="size-4 shrink-0 opacity-50"
            weight="regular"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className="w-[var(--radix-popover-trigger-width)] overflow-hidden p-0"
      >
        <div className="px-3 pt-2.5 pb-1.5">
          <Input
            size="md"
            value={patientPicker.searchQuery}
            onChange={(e) => patientPicker.setSearchQuery(e.target.value)}
            onKeyDown={patientPicker.handleKeyDown}
            placeholder={t(
              'patientDetail.createVisitDialog.patientPicker.searchPlaceholder',
              'Search patients...'
            )}
            prefixIcon={
              <MagnifyingGlassIcon className="size-4.5" weight="regular" />
            }
            suffixIcon={
              patientPicker.isFetching ? (
                <SpinnerIcon className="size-4 animate-spin text-text-tertiary" />
              ) : undefined
            }
            autoFocus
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
