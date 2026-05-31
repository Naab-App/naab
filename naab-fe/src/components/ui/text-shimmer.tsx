import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type TextShimmerProps = {
  as?: ElementType;
  active?: boolean;
  duration?: number;
  spread?: number;
  reverse?: boolean;
  children: ReactNode;
} & HTMLAttributes<HTMLElement>;

export function TextShimmer(props: TextShimmerProps) {
  const {
    as: Component = 'span',
    active = true,
    className,
    duration = 2.5,
    spread = 24,
    reverse = false,
    children,
    style,
    ...rest
  } = props;
  const dynamicSpread = Math.min(Math.max(spread, 8), 45);

  if (!active) {
    return (
      <Component
        className={cn(className, 'inline-block font-medium text-text-secondary')}
        style={style}
        {...rest}
      >
        {children}
      </Component>
    );
  }

  return (
    <Component
      className={cn(
        className,
        'inline-block bg-clip-text font-medium text-transparent',
        reverse
          ? 'animate-[shimmer-reverse_2.5s_infinite_linear]'
          : 'animate-[shimmer_2.5s_infinite_linear]'
      )}
      style={{
        backgroundImage: `linear-gradient(to right, var(--text-tertiary) ${50 - dynamicSpread}%, var(--text-secondary) ${50 - dynamicSpread / 2}%, var(--text-primary) 50%, var(--text-secondary) ${50 + dynamicSpread / 2}%, var(--text-tertiary) ${50 + dynamicSpread}%)`,
        backgroundSize: '200% auto',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        animationDuration: `${duration}s`,
        ...style
      }}
      {...rest}
    >
      {children}
    </Component>
  );
}
