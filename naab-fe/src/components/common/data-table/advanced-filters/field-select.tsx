import type {
  FilterFieldDefinition,
  FilterFieldType
} from '@/@types/common/advanced-filters';
import type { Icon } from '@phosphor-icons/react';
import {
  HashIcon,
  ListBulletsIcon,
  TextAaIcon,
  ToggleLeftIcon
} from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger
} from '@/components/ui/select';
import { cn } from '@/utils/common/cn';

const FIELD_TRIGGER_WIDTH_CLASS = 'w-44 min-w-44 max-w-44';
const FIELD_TYPE_ICONS: Partial<Record<FilterFieldType, Icon>> = {
  string: TextAaIcon,
  number: HashIcon,
  boolean: ToggleLeftIcon,
  enum: ListBulletsIcon
};

function fieldIcon(field: FilterFieldDefinition | undefined): Icon {
  if (!field) {
    return TextAaIcon;
  }
  if (field.icon) {
    return field.icon as Icon;
  }

  return FIELD_TYPE_ICONS[field.type] ?? TextAaIcon;
}

interface FieldSelectProps {
  fields: FilterFieldDefinition[];
  value: string;
  onChange: (value: string) => void;
}

export function FieldSelect(props: FieldSelectProps) {
  const selectedField = props.fields.find((field) => field.id === props.value);
  const TriggerIcon = fieldIcon(selectedField);

  return (
    <Select value={props.value} onValueChange={props.onChange}>
      <SelectTrigger
        className={cn(
          'h-9 gap-2 text-sm ps-3 pe-2 whitespace-nowrap',
          FIELD_TRIGGER_WIDTH_CLASS
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <TriggerIcon className="size-4 shrink-0 text-text-tertiary" />
          <TruncateText className="whitespace-nowrap">
            {selectedField?.label ?? ''}
          </TruncateText>
        </span>
      </SelectTrigger>
      <SelectContent>
        {props.fields.map((field) => {
          const ItemIcon = fieldIcon(field);

          return (
            <SelectItem key={field.id} value={field.id}>
              <span className="flex min-w-0 items-center gap-2">
                <ItemIcon className="size-4 shrink-0 text-text-tertiary" />
                <TruncateText>{field.label}</TruncateText>
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
