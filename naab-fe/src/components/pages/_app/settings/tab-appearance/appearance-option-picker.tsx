import type { AppearancePickerOption } from '@/@types/pages/_app/settings/tab-appearance/appearance-option-picker';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import { useAppearanceOptionPicker } from '@/hooks/pages/_app/settings/tab-appearance/appearance-option-picker';
import { cn } from '@/utils/common/cn';

interface AppearanceOptionPickerProps {
  value: string;
  onValueChange: (value: string) => void;
  options: AppearancePickerOption[];
  disabled?: boolean;
  animatedTabs?: boolean;
}

interface AppearanceOptionLabelProps {
  option: AppearancePickerOption;
  iconRowClassName?: string;
}

function AppearanceOptionLabel(props: AppearanceOptionLabelProps) {
  if (props.option.icon) {
    return (
      <span
        className={cn(
          'flex min-w-0 items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0',
          props.iconRowClassName
        )}
      >
        {props.option.icon}
        <TruncateText className="min-w-0 text-inherit">
          {props.option.label}
        </TruncateText>
      </span>
    );
  }

  return (
    <TruncateText className="text-inherit">{props.option.label}</TruncateText>
  );
}

export function AppearanceOptionPicker(props: AppearanceOptionPickerProps) {
  const appearanceOptionPicker = useAppearanceOptionPicker(props);

  if (appearanceOptionPicker.showAsDropdown) {
    return (
      <Select
        value={props.value}
        onValueChange={props.onValueChange}
        disabled={props.disabled}
      >
        <SelectTrigger className="min-w-28 lg:min-w-36 h-8 lg:h-10 text-xs lg:text-sm">
          {appearanceOptionPicker.selectedOption?.icon ? (
            <span className="flex min-w-0 flex-1 items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
              {appearanceOptionPicker.selectedOption.icon}
              <SelectValue />
            </span>
          ) : (
            <SelectValue />
          )}
        </SelectTrigger>
        <SelectContent>
          {props.options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              itemLabel={option.label}
            >
              <AppearanceOptionLabel option={option} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  return (
    <Tabs value={props.value} onValueChange={appearanceOptionPicker.handleTabChange}>
      <TabsList animated={props.animatedTabs}>
        {props.options.map((option) => (
          <TabsTab
            key={option.value}
            value={option.value}
            disabled={props.disabled}
          >
            <AppearanceOptionLabel option={option} />
          </TabsTab>
        ))}
      </TabsList>
    </Tabs>
  );
}
