import { CheckIcon } from '@phosphor-icons/react';
import type { VirtualItem } from '@tanstack/react-virtual';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import type {
  PatientPickerHook,
  PatientPickerItem as PatientPickerItemType
} from '@/hooks/pages/_app/patient-detail/patient-picker';

interface PatientPickerItemProps {
  patientPicker: PatientPickerHook;
  item: PatientPickerItemType;
  virtualItem: VirtualItem;
}

export function PatientPickerItem(props: PatientPickerItemProps) {
  const isSelected = props.item.id === props.patientPicker.selectedPatientId;
  const patientName =
    `${props.item.firstName} ${props.item.lastName}`.trim();

  return (
    <button
      type="button"
      onClick={() => props.patientPicker.handleSelect(props.item)}
      data-highlighted={
        props.virtualItem.index === props.patientPicker.highlightedIndex
      }
      style={{
        height: `${props.virtualItem.size}px`,
        transform: `translateY(${props.virtualItem.start}px)`
      }}
      className="absolute inset-x-1 top-0 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-secondary/40 data-[highlighted=true]:bg-secondary/40"
    >
      <UserAvatar
        name={patientName}
        imageUrl={props.item.photoUrl}
        size="sm"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <TruncateText
          as="span"
          className="text-start text-sm font-medium text-text-primary"
        >
          {patientName}
        </TruncateText>
        {props.item.customId && (
          <span className="text-xs text-text-tertiary">
            {props.item.customId}
          </span>
        )}
      </div>
      {isSelected && (
        <CheckIcon className="size-4 shrink-0 text-primary" weight="bold" />
      )}
    </button>
  );
}
