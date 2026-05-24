import {
  CloudArrowUpIcon,
  ProhibitIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { motion } from 'motion/react';

interface GlobalDropOverlayCenterIconProps {
  variant: 'upload' | 'invalid' | 'storage-full';
}

export function GlobalDropOverlayCenterIcon(
  props: GlobalDropOverlayCenterIconProps
) {
  if (props.variant === 'storage-full') {
    return (
      <div className="relative flex items-center justify-center size-22 rounded-full bg-destructive/10 border border-destructive/20">
        <WarningCircleIcon
          weight="duotone"
          className="size-12 text-destructive"
        />
      </div>
    );
  }

  const isInvalid = props.variant === 'invalid';
  const glowVar = isInvalid ? 'var(--error)' : 'var(--primary)';
  const shellClass = isInvalid
    ? 'bg-destructive/10 border-destructive/20'
    : 'bg-primary/10 border-primary/20';
  const iconClass = isInvalid ? 'size-12 text-destructive' : 'size-11 text-primary';

  return (
    <div className="relative">
      <motion.div
        className="absolute -inset-4 rounded-full opacity-[0.45]"
        style={{
          background: `radial-gradient(circle, color-mix(in srgb, ${glowVar} ${isInvalid ? '22%' : '20%'}, transparent), transparent 70%)`
        }}
        animate={{
          scale: [1, 1.45, 1]
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />
      <div
        className={`relative flex items-center justify-center size-22 rounded-full border ${shellClass}`}
      >
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
        >
          {isInvalid ? (
            <ProhibitIcon weight="duotone" className={iconClass} />
          ) : (
            <CloudArrowUpIcon weight="duotone" className={iconClass} />
          )}
        </motion.div>
      </div>
    </div>
  );
}
