import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { SensitiveValue } from '@/components/common/sensitive-value/sensitive-value';
import { TruncateText } from '@/components/common/truncate-text';
import { Card, CardContent } from '@/components/ui/card';
import { useSensitiveNumbers } from '@/hooks/common/use-sensitive-numbers';
import { cn } from '@/utils/common/cn';

export interface StatCardProps {
  title: string;
  value: ReactNode;
  icon: Icon;
  sensitive?: boolean;
  variant?: 'default' | 'success' | 'error';
  className?: string;
}

export function StatCard(props: StatCardProps) {
  const IconComponent = props.icon;
  const variant = props.variant ?? 'default';
  const displayValue =
    variant === 'error' ? (
      typeof props.value === 'string' || typeof props.value === 'number' ? (
        `-${props.value}`
      ) : (
        <>-{props.value}</>
      )
    ) : (
      props.value
    );
  const sensitiveNumbers = useSensitiveNumbers();
  const isSensitive = props.sensitive ?? false;

  return (
    <Card
      className={cn(
        'group border shrink-0 snap-start transition-transform duration-300 p-3 md:p-4',
        'flex-[0_0_100%]',
        '@[480px]:flex-[0_0_calc(50%-0.5*var(--stat-gap))]',
        '@[720px]:flex-[0_0_calc(33.333%-0.667*var(--stat-gap))]',
        '@[960px]:flex-[0_0_calc(25%-0.75*var(--stat-gap))]',
        isSensitive && sensitiveNumbers.hideByDefault
          ? 'cursor-pointer'
          : 'cursor-default',
        props.className
      )}
      onClick={
        isSensitive && sensitiveNumbers.hideByDefault
          ? sensitiveNumbers.toggle
          : undefined
      }
    >
      <CardContent className="flex flex-row items-center gap-2.5 md:gap-x-4 p-0">
        <div className="flex items-center justify-center size-10 md:size-12 rounded-lg md:rounded-xl bg-secondary/50 shrink-0">
          <IconComponent className="size-5 md:size-6 text-secondary-foreground" />
        </div>
        <div className="flex flex-col gap-y-0.5 md:gap-y-1">
          <TruncateText
            as="p"
            className="text-text-secondary text-sm md:text-sm font-medium"
          >
            {props.title}
          </TruncateText>
          {isSensitive ? (
            <SensitiveValue
              value={displayValue}
              as="p"
              className="text-text-primary text-lg md:text-xl font-bold"
              hideNumbers={sensitiveNumbers}
            />
          ) : (
            <p className="text-text-primary text-lg md:text-xl font-bold">
              {displayValue}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
