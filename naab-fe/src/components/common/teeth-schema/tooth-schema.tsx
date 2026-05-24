import type { ToothSchemaConfig } from '@/@types/common/components/teeth-schema/tooth-schema';
import type { ToothColorPalette } from '@/components/common/teeth-schema/treatment-colors';
import type { ToothStatus } from '@/components/common/teeth-schema/types';
import { DEFAULT_TOOTH_SVG_STYLE } from '@/constants/common/tooth-schema';
import { cn } from '@/utils/common/cn';
import { getToothColors } from '@/utils/common/tooth-schema/colors';
import { renderToothSvg } from '@/utils/common/tooth-schema/render-tooth-svg';

interface ToothSchemaProps {
  config: ToothSchemaConfig;
  status?: ToothStatus;
  customColors?: ToothColorPalette;
  isSelected?: boolean;
  hasHoverEffect?: boolean;
  onClick?: (toothNumber: number) => void;
}

export function ToothSchema(props: ToothSchemaProps) {
  const size = props.config.size ?? 30;
  const hasHoverEffect = props.hasHoverEffect ?? true;
  const svg = renderToothSvg({
    tooth: props.config.renderTooth ?? props.config.tooth,
    size,
    colors: getToothColors(
      props.status,
      props.isSelected,
      props.customColors
    ),
    svgStyle: DEFAULT_TOOTH_SVG_STYLE
  });

  if (!svg) {
    return null;
  }

  return (
    <div
      className={cn(
        'relative rounded-xl transition-transform duration-150',
        typeof size === 'string' ? 'aspect-square h-full w-full' : 'h-fit w-fit',
        hasHoverEffect && 'cursor-pointer hover:scale-110',
        props.isSelected && 'scale-110',
        props.config.className
      )}
      onClick={
        props.onClick
          ? () => props.onClick?.(props.config.tooth)
          : undefined
      }
    >
      {svg}
    </div>
  );
}
