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
import { useBreakpoint } from '@/hooks/common/breakpoint';

interface AppearanceOptionPickerProps {
  value: string;
  onValueChange: (value: string) => void;
  options: AppearancePickerOption[];
  disabled?: boolean;
  animatedTabs?: boolean;
}

export function AppearanceOptionPicker(props: AppearanceOptionPickerProps) {
  const { isBelow } = useBreakpoint();
  const showAsDropdown = isBelow('lg');
  const selectedOption = props.options.find(
    (option) => option.value === props.value
  );

  if (showAsDropdown) {
    return (
      <Select
        value={props.value}
        onValueChange={props.onValueChange}
        disabled={props.disabled}
      >
        <SelectTrigger className="min-w-28 lg:min-w-36 h-8 lg:h-10 text-xs lg:text-sm">
          {selectedOption?.icon ? (
            <span className="flex min-w-0 flex-1 items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
              {selectedOption.icon}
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
              {option.icon ? (
                <span className="flex min-w-0 items-center gap-2">
                  {option.icon}
                  <TruncateText className="min-w-0 text-inherit">
                    {option.label}
                  </TruncateText>
                </span>
              ) : (
                <TruncateText className="text-inherit">
                  {option.label}
                </TruncateText>
              )}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  const handleTabChange = (value: string | number | null) => {
    if (value) {
      props.onValueChange(String(value));
    }
  };

  return (
    <Tabs value={props.value} onValueChange={handleTabChange}>
      <TabsList animated={props.animatedTabs}>
        {props.options.map((option) => (
          <TabsTab
            key={option.value}
            value={option.value}
            disabled={props.disabled}
          >
            {option.icon}
            <TruncateText className="min-w-0 text-inherit">
              {option.label}
            </TruncateText>
          </TabsTab>
        ))}
      </TabsList>
    </Tabs>
  );
}
