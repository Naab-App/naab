import { useState, useEffect } from 'react';
import { CheckIcon, PlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import { cn } from '@/utils/common';

interface ColorPickerSectionProps {
  value: string;
  onChange: (color: string) => void;
}

const isPresetColor = (color: string) =>
  COLOR_OPTIONS.some((opt) => opt.value.toLowerCase() === color.toLowerCase());

const isValidHex = (hex: string) => /^#[0-9A-Fa-f]{6}$/.test(hex);

const normalizeHex = (hex: string): string => {
  const trimmed = hex.trim();
  if (!trimmed.startsWith('#')) {
    return `#${trimmed}`;
  }
  return trimmed;
};

export function ColorPickerSection(props: ColorPickerSectionProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [hexInput, setHexInput] = useState(props.value);
  const [hexError, setHexError] = useState(false);
  const isCustom = !isPresetColor(props.value);
  useEffect(() => {
    setHexInput(props.value);
    setHexError(false);
  }, [props.value]);
  const handleColorPickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const color = e.target.value;
    setHexInput(color);
    setHexError(false);
    props.onChange(color);
  };
  const handleHexInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setHexInput(value);
    const normalized = normalizeHex(value);
    if (isValidHex(normalized)) {
      setHexError(false);
      props.onChange(normalized.toLowerCase());
    } else {
      setHexError(value.length > 0);
    }
  };
  const handlePresetClick = (color: string) => {
    props.onChange(color);
    setHexInput(color);
    setHexError(false);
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
        <Popover open={isOpen} onOpenChange={setIsOpen}>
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
          <PopoverContent className="w-56 p-3" align="start">
            <div className="flex flex-col gap-y-3">
              <div className="flex items-center gap-x-2">
                <div
                  className="size-10 rounded-lg border border-border-default shrink-0"
                  style={{ backgroundColor: isValidHex(normalizeHex(hexInput)) ? normalizeHex(hexInput) : props.value }}
                />
                <input
                  type="color"
                  value={isValidHex(normalizeHex(hexInput)) ? normalizeHex(hexInput) : props.value}
                  onChange={handleColorPickerChange}
                  className="size-10 rounded-lg cursor-pointer border-0 p-0 bg-transparent [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-border-default [&::-webkit-color-swatch]:border [&::-moz-color-swatch]:rounded-lg [&::-moz-color-swatch]:border-border-default [&::-moz-color-swatch]:border"
                />
              </div>
              <div className="flex flex-col gap-y-1">
                <Input
                  value={hexInput}
                  onChange={handleHexInputChange}
                  placeholder={t('settings.appearance.systemColor.customPlaceholder')}
                  className="font-mono text-sm"
                  variant={hexError ? 'error' : 'default'}
                  maxLength={7}
                />
                {hexError && (
                  <span className="text-xs text-error">
                    {t('settings.appearance.systemColor.invalidHex')}
                  </span>
                )}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </AppearanceSection>
  );
}
