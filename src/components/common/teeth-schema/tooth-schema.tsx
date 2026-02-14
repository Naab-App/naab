import type { KeyboardEvent, MouseEvent } from 'react';
import { forwardRef } from 'react';
import type { ToothColorPalette } from '@/components/common/teeth-schema/treatment-colors';
import type { ToothStatus } from '@/components/common/teeth-schema/types';
import { cn } from '@/utils/common/cn';
import {
  DEFAULT_TOOTH_SVG_STYLE,
  getToothColors
} from '@/utils/common/tooth-schema/colors';
import { renderToothSvg } from '@/utils/common/tooth-schema/render-tooth-svg';

interface ToothSchemaConfig {
  tooth: number;
  className?: string;
  size?: number;
}

interface ToothSchemaProps {
  config: ToothSchemaConfig;
  status?: ToothStatus;
  customColors?: ToothColorPalette;
  isSelected?: boolean;
  onClick?: (
    toothNumber: number,
    event?: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>
  ) => void;
}

export const ToothSchema = forwardRef<HTMLDivElement, ToothSchemaProps>(
  function toothSchemaComponent(props, ref) {
    const size = props.config.size ?? 30;
    const colors = getToothColors(
      props.status,
      props.isSelected,
      props.customColors
    );

    const svg = renderToothSvg({
      tooth: props.config.tooth,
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
        aria-pressed={props.isSelected}
        className={cn(
          'relative h-fit w-fit rounded-xl',
          'cursor-pointer transition-transform duration-150 hover:scale-110 focus-visible:outline-none',
          props.isSelected && 'scale-105',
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
