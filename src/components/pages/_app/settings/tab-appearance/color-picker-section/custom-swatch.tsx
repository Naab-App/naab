import { CheckIcon, PencilSimpleIcon, XIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import type { VisibleCustomColor } from '@/hooks/pages/_app/settings/color-picker-section';
import { cn } from '@/utils/common';
import { getContrastForeground } from '@/utils/common/apply-preferences';

interface CustomSwatchProps {
  customColor: VisibleCustomColor;
  isSelected: boolean;
  onClick: (
    customColor: VisibleCustomColor,
    event: React.MouseEvent<HTMLButtonElement>
  ) => void;
  onRemove: (
    customColor: VisibleCustomColor,
    event: React.MouseEvent<HTMLButtonElement>
  ) => void;
  onRegisterAnchor: (anchorKey: string, element: HTMLElement | null) => void;
  starredTitle: string;
  customTitle: string;
  unstarTitle: string;
  removeTitle: string;
}

export function CustomSwatch(props: CustomSwatchProps) {
  const isStarred = props.customColor.source === 'starred';
  const buttonTitle = isStarred ? props.starredTitle : props.customTitle;
  const customSwatchForeground = getContrastForeground(props.customColor.color);
  return (
    <div
      className="relative group"
      ref={(element) => {
        props.onRegisterAnchor(props.customColor.anchorKey, element);
      }}
    >
      <Button
        type="button"
        variant="ghost"
        size="equal"
        roundness="full"
        onClick={(event) => {
          props.onClick(props.customColor, event);
        }}
        className={cn(
          'size-8 p-0 transition-all duration-200 hover:scale-110',
          !isStarred &&
            cn(
              'border-2 border-dashed',
              customSwatchForeground === '#ffffff'
                ? 'border-white/50'
                : 'border-black/20'
            ),
          props.isSelected && 'ring-2 ring-offset-2 ring-offset-background-base'
        )}
        style={{
          backgroundColor: props.customColor.color,
          ['--tw-ring-color' as string]: props.customColor.color
        }}
        title={buttonTitle}
      >
        {props.isSelected ? (
          <CheckIcon
            className="size-4"
            weight="bold"
            style={{ color: customSwatchForeground }}
          />
        ) : (
          isStarred && (
            <PencilSimpleIcon
              className="size-3.5 opacity-0 group-hover:opacity-70 transition-opacity"
              weight="bold"
              style={{ color: customSwatchForeground }}
            />
          )
        )}
      </Button>
      {!props.isSelected && (
        <Button
          type="button"
          variant="outline"
          size="equal"
          roundness="full"
          onClick={(event) => {
            props.onRemove(props.customColor, event);
          }}
          className="absolute -top-1 -end-1 size-4 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
          title={isStarred ? props.unstarTitle : props.removeTitle}
        >
          <XIcon className="size-2.5 text-text-secondary" weight="bold" />
        </Button>
      )}
    </div>
  );
}
