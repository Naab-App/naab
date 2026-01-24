import { useState, useEffect } from 'react';
import { CheckIcon, PlusIcon } from '@phosphor-icons/react';
import { HexColorPicker, HexColorInput } from 'react-colorful';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import { cn } from '@/utils/common';

interface ColorPickerSectionProps {
  value: string;
  onChange: (color: string) => void;
}

const isPresetColor = (color: string) =>
  COLOR_OPTIONS.some((opt) => opt.value.toLowerCase() === color.toLowerCase());

export function ColorPickerSection(props: ColorPickerSectionProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [localColor, setLocalColor] = useState(props.value);
  const [livePreview, setLivePreview] = useState(false);
  const [originalColor, setOriginalColor] = useState(props.value);
  const isCustom = !isPresetColor(props.value);
  useEffect(() => {
    setLocalColor(props.value);
  }, [props.value]);
  const handleColorChange = (color: string) => {
    setLocalColor(color);
    if (livePreview) {
      props.onChange(color);
    }
  };
  const handleOpenChange = (open: boolean) => {
    if (open) {
      setOriginalColor(props.value);
    } else {
      if (livePreview) {
        props.onChange(originalColor);
      }
      setLocalColor(originalColor);
    }
    setIsOpen(open);
  };
  const handleLivePreviewChange = (enabled: boolean) => {
    if (!enabled && livePreview) {
      props.onChange(originalColor);
    }
    if (enabled && !livePreview) {
      props.onChange(localColor);
    }
    setLivePreview(enabled);
  };
  const handlePresetClick = (color: string) => {
    setLocalColor(color);
    props.onChange(color);
  };
  return (
    <AppearanceSection
      title={t('settings.appearance.systemColor.title')}
      description={t('settings.appearance.systemColor.description')}
    >
      <div className="flex items-center gap-x-2">
        {COLOR_OPTIONS.map((color) => {
          const isSelected = props.value.toLowerCase() === color.value.toLowerCase();
          return (
            <button
              key={color.value}
              type="button"
              onClick={() => handlePresetClick(color.value)}
              className={cn(
                'size-8 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer',
                'hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-base',
                isSelected && 'ring-2 ring-offset-2 ring-offset-background-base'
              )}
              style={{
                backgroundColor: color.value,
                ['--tw-ring-color' as string]: color.value
              }}
              title={color.label}
            >
              {isSelected && (
                <CheckIcon className="size-4 text-white" weight="bold" />
              )}
            </button>
          );
        })}
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(
                'size-8 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer',
                'hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-base',
                isCustom
                  ? 'ring-2 ring-offset-2 ring-offset-background-base'
                  : 'border-2 border-dashed border-border-default hover:border-text-secondary'
              )}
              style={{
                backgroundColor: isCustom ? props.value : 'transparent',
                ['--tw-ring-color' as string]: isCustom ? props.value : undefined
              }}
              title={t('settings.appearance.systemColor.custom')}
            >
              {isCustom ? (
                <CheckIcon className="size-4 text-white" weight="bold" />
              ) : (
                <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="start">
            <div className="flex flex-col">
              <div className="p-3">
                <HexColorPicker
                  color={localColor}
                  onChange={handleColorChange}
                  className="w-full!"
                />
              </div>
              <div className="flex items-center gap-x-3 px-3 pb-3">
                <div
                  className="size-10 rounded-lg border border-border-default shrink-0 shadow-sm"
                  style={{ backgroundColor: localColor }}
                />
                <HexColorInput
                  color={localColor}
                  onChange={handleColorChange}
                  prefixed
                  className="flex-1 h-10 px-3 font-mono text-sm uppercase bg-background-base border border-border-default rounded-lg transition-colors focus:outline-none focus:border-primary text-text-primary"
                />
              </div>
              <div className="flex items-center justify-between px-3 py-2.5 border-t border-border-default bg-background-surface/50">
                <Label className="text-sm text-text-secondary cursor-pointer" htmlFor="live-preview">
                  {t('settings.appearance.systemColor.livePreview')}
                </Label>
                <Switch
                  id="live-preview"
                  checked={livePreview}
                  onCheckedChange={handleLivePreviewChange}
                />
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </AppearanceSection>
  );
}
