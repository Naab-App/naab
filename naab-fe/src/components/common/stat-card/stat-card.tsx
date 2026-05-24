import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { SensitiveValue } from '@/components/common/sensitive-value';
import {
  type StatCardSizingPreset,
  getStatCardLayoutSizing
} from '@/components/common/stat-card/stat-card-layout';
import { TruncateText } from '@/components/common/truncate-text';
import { Card, CardContent } from '@/components/ui/card';
import { useSensitiveNumbers } from '@/hooks/common/sensitive-numbers';
import { cn } from '@/utils/common/cn';

export type { StatCardSizingPreset } from '@/components/common/stat-card/stat-card-layout';

export interface StatCardProps {
  title: string;
  value: ReactNode;
  icon: Icon;
  sensitive?: boolean;
  variant?: 'default' | 'success' | 'error';
  sizingPreset?: StatCardSizingPreset;
  className?: string;
}

const DEFAULT_RESPONSIVE_FLEX_CLASSES = [
  '@[480px]:flex-[1_0_calc(50%-0.5*var(--stat-gap))]',
  '@[720px]:flex-[1_0_calc(33.333%-0.667*var(--stat-gap))]',
  '@[960px]:flex-[1_0_calc(25%-0.75*var(--stat-gap))]'
] as const;

const VALUE_CLASSNAME = 'text-text-primary text-lg md:text-xl font-bold';

function isZeroLikeNumericString(value: string): boolean {
  return /\d/.test(value) && !/[1-9]/.test(value);
}

function shouldPrefixErrorMinus(value: ReactNode): boolean {
  if (typeof value === 'number') {
    return value !== 0;
  }

  if (typeof value === 'string') {
    return !isZeroLikeNumericString(value);
  }

  return true;
}

function prefixMinus(value: ReactNode): ReactNode {
  if (typeof value === 'string' || typeof value === 'number') {
    return `-${value}`;
  }

  return <>-{value}</>;
}

export function StatCard(props: StatCardProps) {
  const sensitiveNumbers = useSensitiveNumbers();
  const isSensitive = props.sensitive ?? false;
  const isClickToReveal = isSensitive && sensitiveNumbers.hideByDefault;
  const layoutSizing = props.sizingPreset
    ? getStatCardLayoutSizing(props.sizingPreset)
    : undefined;
  const IconComponent = props.icon;
  const variant = props.variant ?? 'default';
  const displayValue =
    variant === 'error' && shouldPrefixErrorMinus(props.value)
      ? prefixMinus(props.value)
      : props.value;

  return (
    <Card
      style={
        layoutSizing ? { minWidth: layoutSizing.minWidthPx } : undefined
      }
      className={cn(
        'group border snap-start transition-transform duration-300 p-3 md:p-4',
        'flex-[1_0_100%]',
        layoutSizing
          ? [
              layoutSizing.twoColumnFlexClass,
              layoutSizing.threeColumnFlexClass,
              layoutSizing.fourColumnFlexClass
            ]
          : DEFAULT_RESPONSIVE_FLEX_CLASSES,
        isClickToReveal ? 'cursor-pointer' : 'cursor-default',
        props.className
      )}
      onClick={isClickToReveal ? sensitiveNumbers.toggle : undefined}
    >
      <CardContent className="flex flex-row items-center gap-2.5 md:gap-x-4 p-0">
        <div className="flex items-center justify-center size-10 md:size-12 rounded-lg md:rounded-xl bg-secondary/50 shrink-0">
          <IconComponent className="size-5 md:size-6 text-secondary-foreground" />
        </div>
        <div className="flex min-w-0 flex-col gap-y-0.5 md:gap-y-1">
          <TruncateText
            as="p"
            className="text-text-secondary text-sm font-medium"
          >
            {props.title}
          </TruncateText>
          {isSensitive ? (
            <SensitiveValue
              value={displayValue}
              as="p"
              className={VALUE_CLASSNAME}
              hideNumbers={sensitiveNumbers}
            />
          ) : (
            <p className={VALUE_CLASSNAME}>{displayValue}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
