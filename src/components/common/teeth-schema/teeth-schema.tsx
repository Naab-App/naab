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
}

const TEETH_CONFIG = [
  { tooth: 21, size: 33, className: 'absolute left-46.5 top-15.5' },
  { tooth: 22, size: 30, className: 'absolute left-54 top-17' },
  { tooth: 23, size: 36, className: 'absolute left-58.5 top-20.5' },
  { tooth: 24, size: 38, className: 'absolute left-62 top-25.5' },
  { tooth: 25, size: 40, className: 'absolute left-64.5 top-31.5' },
  { tooth: 26, size: 47, className: 'absolute left-66.5 top-37.5' },
  { tooth: 27, size: 47, className: 'absolute left-67.5 top-47.5' },
  { tooth: 28, size: 43, className: 'absolute left-68.5 top-57.5' },
  { tooth: 11, size: 35, className: 'absolute left-38 top-15.5' },
  { tooth: 12, size: 31, className: 'absolute left-31 top-17' },
  { tooth: 13, size: 35, className: 'absolute left-26 top-21' },
  { tooth: 14, size: 40, className: 'absolute left-21.5 top-25.5' },
  { tooth: 15, size: 40, className: 'absolute left-18.5 top-31.5' },
  { tooth: 16, size: 47, className: 'absolute left-15 top-37.5' },
  { tooth: 17, size: 47, className: 'absolute left-14 top-47.5' },
  { tooth: 18, size: 45, className: 'absolute left-13.5 top-57' },
  { tooth: 48, size: 45, className: 'absolute left-14 top-75' },
  { tooth: 47, size: 45, className: 'absolute left-14 top-84' },
  { tooth: 46, size: 48, className: 'absolute left-15 top-93.5' },
  { tooth: 45, size: 43, className: 'absolute left-18 top-103' },
  { tooth: 44, size: 39, className: 'absolute left-21.5 top-108' },
  { tooth: 43, size: 35, className: 'absolute left-26 top-112.5' },
  { tooth: 42, size: 30, className: 'absolute left-31.5 top-115.5' },
  { tooth: 41, size: 34, className: 'absolute left-38.5 top-116' },
  { tooth: 31, size: 34, className: 'absolute left-46.5 top-116' },
  { tooth: 32, size: 30, className: 'absolute left-54 top-115.5' },
  { tooth: 33, size: 35, className: 'absolute left-58.5 top-113' },
  { tooth: 34, size: 40, className: 'absolute left-62 top-108' },
  { tooth: 35, size: 40, className: 'absolute left-64.5 top-103' },
  { tooth: 36, size: 48, className: 'absolute left-66.5 top-93.5' },
  { tooth: 37, size: 48, className: 'absolute left-67.5 top-83.5' },
  { tooth: 38, size: 42, className: 'absolute left-69 top-75' }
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
        isHorizontal ? 'h-70 w-full' : 'h-100 w-95'
      )}
    >
      <div
        className={cn(
          'relative h-100 w-95',
          isHorizontal &&
            'rotate-90 origin-center scale-[0.93] relative left-19.5 top-0.5'
        )}
      >
        {TEETH_CONFIG.map((config) => (
          <ToothSchema
            key={config.tooth}
            tooth={config.tooth}
            size={config.size}
            className={config.className}
            status={getStatus(config.tooth)}
            isSelected={props.selectedTooth === config.tooth}
            onClick={props.onToothSelect}
          />
        ))}
      </div>
    </div>
  );
}
