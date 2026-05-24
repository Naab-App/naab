import type { EventColor } from '@/@types/common/big-calendar';
import { cn } from '@/utils/common/cn';

const eventBulletColorClass = {
  blue: 'bg-blue-600',
  green: 'bg-green-600',
  red: 'bg-red-600',
  yellow: 'bg-yellow-600',
  purple: 'bg-purple-600',
  gray: 'bg-neutral-600',
  orange: 'bg-orange-600'
} satisfies Record<EventColor, string>;

interface EventBulletProps {
  color: EventColor;
  className?: string;
}

export function EventBullet(props: EventBulletProps) {
  return (
    <div
      className={cn(
        'size-2 rounded-full',
        eventBulletColorClass[props.color],
        props.className
      )}
    />
  );
}
