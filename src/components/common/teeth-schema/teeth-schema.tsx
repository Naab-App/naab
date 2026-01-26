import type { ReactNode } from 'react';

import { ToothSchema } from './tooth-schema';
import type { TeethData, ToothStatus } from './types';
import { cn } from '@/utils/common';

interface TeethSchemaProps {
  selectedTooth?: number | null;
  onToothSelect?: (toothNumber: number) => void;
  getToothStatus?: (toothNumber: number) => ToothStatus;
  teethData?: TeethData;
  /** 'vertical' (default) or 'horizontal' (rotated 90deg clockwise) */
  orientation?: 'vertical' | 'horizontal';
  /** Render function to wrap each tooth (e.g., with PopoverAnchor) */
  renderToothWrapper?: (
    toothNumber: number,
    toothElement: ReactNode
  ) => ReactNode;
}

const TEETH_CONFIG = [
  { tooth: 21, size: 33, className: 'absolute left-33.5 top-2.5' },
  { tooth: 22, size: 30, className: 'absolute left-41 top-4' },
  { tooth: 23, size: 36, className: 'absolute left-45.5 top-7.5' },
  { tooth: 24, size: 38, className: 'absolute left-49 top-12.5' },
  { tooth: 25, size: 40, className: 'absolute left-51.5 top-18.5' },
  { tooth: 26, size: 47, className: 'absolute left-53.5 top-24.5' },
  { tooth: 27, size: 47, className: 'absolute left-54.5 top-34.5' },
  { tooth: 28, size: 43, className: 'absolute left-55.5 top-44.5' },
  { tooth: 11, size: 35, className: 'absolute left-25 top-2.5' },
  { tooth: 12, size: 31, className: 'absolute left-18 top-4' },
  { tooth: 13, size: 35, className: 'absolute left-13 top-8' },
  { tooth: 14, size: 40, className: 'absolute left-8.5 top-12.5' },
  { tooth: 15, size: 40, className: 'absolute left-5.5 top-18.5' },
  { tooth: 16, size: 47, className: 'absolute left-2 top-24.5' },
  { tooth: 17, size: 47, className: 'absolute left-1 top-34.5' },
  { tooth: 18, size: 45, className: 'absolute left-0 top-44' },
  { tooth: 48, size: 45, className: 'absolute left-1 top-62' },
  { tooth: 47, size: 45, className: 'absolute left-1 top-71' },
  { tooth: 46, size: 48, className: 'absolute left-2 top-80.5' },
  { tooth: 45, size: 43, className: 'absolute left-5 top-90' },
  { tooth: 44, size: 39, className: 'absolute left-8.5 top-95' },
  { tooth: 43, size: 35, className: 'absolute left-13 top-99.5' },
  { tooth: 42, size: 30, className: 'absolute left-18.5 top-102.5' },
  { tooth: 41, size: 34, className: 'absolute left-25.5 top-103' },
  { tooth: 31, size: 34, className: 'absolute left-33.5 top-103' },
  { tooth: 32, size: 30, className: 'absolute left-41 top-102.5' },
  { tooth: 33, size: 35, className: 'absolute left-45.5 top-100' },
  { tooth: 34, size: 40, className: 'absolute left-49 top-95' },
  { tooth: 35, size: 40, className: 'absolute left-51.5 top-90' },
  { tooth: 36, size: 48, className: 'absolute left-53.5 top-80.5' },
  { tooth: 37, size: 48, className: 'absolute left-54.5 top-70.5' },
  { tooth: 38, size: 42, className: 'absolute left-56 top-62' }
];

export function TeethSchema(props: TeethSchemaProps) {
  const orientation = props.orientation ?? 'vertical';
  const isHorizontal = orientation === 'horizontal';

  const getStatus = (toothNumber: number): ToothStatus => {
    if (props.teethData && props.teethData[toothNumber]) {
      return props.teethData[toothNumber].status;
    }
    return props.getToothStatus ? props.getToothStatus(toothNumber) : 'healthy';
  };

  // Vertical: standard dental chart layout
  // Horizontal: rotated 90deg clockwise for compact horizontal display
  return (
    <div
      className={cn(
        'flex items-center justify-center overflow-hidden',
        isHorizontal ? 'h-70 w-full' : 'h-114 w-67'
      )}
    >
      <div
        className={cn(
          'relative h-114 w-67',
          isHorizontal &&
            'rotate-90 origin-center scale-[0.90] relative left-19.5 top-0.5'
        )}
      >
        {TEETH_CONFIG.map((config) => {
          const toothElement = (
            <ToothSchema
              key={config.tooth}
              tooth={config.tooth}
              size={config.size}
              className={config.className}
              status={getStatus(config.tooth)}
              isSelected={props.selectedTooth === config.tooth}
              onClick={props.onToothSelect}
            />
          );
          if (props.renderToothWrapper) {
            return props.renderToothWrapper(config.tooth, toothElement);
          }
          return toothElement;
        })}
      </div>
    </div>
  );
}

export { TEETH_CONFIG };
