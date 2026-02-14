import { CheckIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { getContrastForeground } from '@/utils/common/apply-preferences';
import { cn } from '@/utils/common/cn';

interface PresetSwatchProps {
  presetSwatch: {
    color: string;
    label: string;
    isSelected: boolean;
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  };
}

export function PresetSwatch(props: PresetSwatchProps) {
  const { presetSwatch } = props;
  const swatchForeground = getContrastForeground(presetSwatch.color);

  return (
    <Button
      type="button"
      variant="ghost"
      size="equal"
      roundness="full"
      onClick={presetSwatch.onClick}
      className={cn(
        'size-8 p-0 transition-all duration-200 hover:scale-110',
        presetSwatch.isSelected &&
          'ring-2 ring-offset-2 ring-offset-background-base'
      )}
      style={{
        backgroundColor: presetSwatch.color,
        ['--tw-ring-color' as string]: presetSwatch.color
      }}
      title={presetSwatch.label}
    >
      {presetSwatch.isSelected && (
        <CheckIcon
          className="size-4"
          weight="bold"
          style={{ color: swatchForeground }}
        />
      )}
    </Button>
  );
}
