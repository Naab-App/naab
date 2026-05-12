import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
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
const FIELD_TYPE_ICONS: Record<string, Icon> = {
  string: TextAaIcon,
  number: HashIcon,
  boolean: ToggleLeftIcon,
  enum: ListBulletsIcon
};

function getFieldTypeIcon(type: string): Icon {
  return FIELD_TYPE_ICONS[type] ?? TextAaIcon;
}

interface FieldSelectProps {
  fields: FilterFieldDefinition[];
  value: string;
  onChange: (value: string) => void;
}

export function FieldSelect(props: FieldSelectProps) {
  const selectedField = props.fields.find((field) => field.id === props.value);
  const SelectedIcon = selectedField?.icon
    ? selectedField.icon
    : selectedField
      ? getFieldTypeIcon(selectedField.type)
      : TextAaIcon;

  return (
    <Select value={props.value} onValueChange={props.onChange}>
      <SelectTrigger
        className={cn(
          'h-9 gap-2 text-sm ps-3 pe-2 whitespace-nowrap',
          FIELD_TRIGGER_WIDTH_CLASS
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <SelectedIcon className="size-4 shrink-0 text-text-tertiary" />
          <TruncateText className="whitespace-nowrap">
            {selectedField?.label ?? ''}
          </TruncateText>
        </span>
      </SelectTrigger>
      <SelectContent>
        {props.fields.map((field) => {
          const Icon = field.icon ?? getFieldTypeIcon(field.type);

          return (
            <SelectItem key={field.id} value={field.id}>
              <div className="flex items-center gap-2">
                <Icon className="size-4 text-text-tertiary shrink-0" />
                <TruncateText>{field.label}</TruncateText>
              </div>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
