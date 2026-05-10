import {
  ClockCountdownIcon,
  CloudSlashIcon,
  GearIcon,
  WifiSlashIcon
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import type { ConnectionIssue } from '@/stores/connection';

const GEAR_ANIMATION = {
  animate: {
    rotate: 360
  },
  transition: {
    duration: 4,
    repeat: Infinity,
    ease: 'linear' as const
  }
};

interface ConnectionCheckIconProps {
  issue: NonNullable<ConnectionIssue>;
}

export function ConnectionCheckIcon(props: ConnectionCheckIconProps) {
  const Icon =
    props.issue === 'offline'
      ? WifiSlashIcon
      : props.issue === 'rate-limited'
        ? ClockCountdownIcon
        : CloudSlashIcon;

  return (
    <div className="relative mb-6">
      <div className="flex size-20 items-center justify-center rounded-full bg-linear-to-br from-primary/20 to-primary/5 ring-4 ring-primary/10">
        <Icon className="size-10 text-primary" weight="duotone" />
      </div>
      <motion.div
        className="absolute -bottom-1 -end-1 flex size-8 items-center justify-center rounded-full bg-background-elevated ring-2 ring-background-base"
        {...GEAR_ANIMATION}
      >
        <GearIcon className="size-5 text-text-tertiary" weight="fill" />
      </motion.div>
    </div>
  );
}
