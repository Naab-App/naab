import type { KeyboardEvent, MouseEvent } from 'react';
import { forwardRef } from 'react';
import type { ToothSchemaConfig } from '@/@types/common/components/teeth-schema/tooth-schema';
import type { ToothColorPalette } from '@/@types/common/components/teeth-schema/treatment-colors';
import type { ToothStatus } from '@/@types/common/components/teeth-schema/types';
import { cn } from '@/utils/common/cn';
import {
  DEFAULT_TOOTH_SVG_STYLE,
  getToothColors
} from '@/utils/common/tooth-schema/colors';
import { renderToothSvg } from '@/utils/common/tooth-schema/render-tooth-svg';

interface ToothSchemaProps {
  config: ToothSchemaConfig;
  status?: ToothStatus;
  customColors?: ToothColorPalette;
  isSelected?: boolean;
  hasHoverEffect?: boolean;
  onClick?: (
    toothNumber: number,
    event?: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>
  ) => void;
}

export const ToothSchema = forwardRef<HTMLDivElement, ToothSchemaProps>(
  function toothSchemaComponent(props, ref) {
    const size = props.config.size ?? 30;
    const usesFluidSize = typeof size === 'string';
    const hasHoverEffect = props.hasHoverEffect ?? true;
    const colors = getToothColors(
      props.status,
      props.isSelected,
      props.customColors
    );

    const shapeTooth = props.config.renderTooth ?? props.config.tooth;
    const svg = renderToothSvg({
      tooth: shapeTooth,
      size,
      colors,
      svgStyle: DEFAULT_TOOTH_SVG_STYLE
    });

    if (!svg) {
      return null;
    }

    const handleClick = (
      event?: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>
    ) => {
      props.onClick?.(props.config.tooth, event);
    };

    return (
      <div
        ref={ref}
        role="button"
        tabIndex={0}
        data-tooth={props.config.tooth}
        data-has-hover={hasHoverEffect}
        className={cn(
          'relative rounded-xl transition-transform duration-150 focus-visible:outline-none',
          usesFluidSize ? 'aspect-square h-full w-full' : 'h-fit w-fit',
          hasHoverEffect && 'cursor-pointer hover:scale-110',
          props.isSelected && 'scale-110',
          props.config.className
        )}
        onClick={(event) => handleClick(event)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleClick(event);
          }
        }}
      >
        {svg}
      </div>
    );
  }
);
