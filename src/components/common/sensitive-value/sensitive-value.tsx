import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { useHideNumbers } from '@/hooks/common';
import { cn } from '@/utils/common';

interface SensitiveValueProps {
  value: string;
  className?: string;
  maskClassName?: string;
  as?: 'span' | 'p';
}

const MASK_CHARS = '\u2022\u2022\u2022\u2022';

const VALUE_VARIANTS = {
  hidden: { opacity: 0, scale: 0.95, filter: 'blur(6px)' },
  visible: { opacity: 1, scale: 1, filter: 'blur(0px)' }
};

const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 30,
  mass: 0.8
};

export function SensitiveValue(props: SensitiveValueProps) {
  const hideNumbers = useHideNumbers();
  const Tag = props.as ?? 'span';

  if (!hideNumbers.hideByDefault) {
    return <Tag className={props.className}>{props.value}</Tag>;
  }

  return (
    <span className="inline-flex items-center gap-1">
      <AnimatePresence mode="wait" initial={false}>
        {hideNumbers.isHidden ? (
          <motion.span
            key="mask"
            className={cn(
              'inline-block tracking-wider select-none',
              props.maskClassName ?? props.className
            )}
            variants={VALUE_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={SPRING_TRANSITION}
          >
            {MASK_CHARS}
          </motion.span>
        ) : (
          <motion.span
            key="value"
            className={cn('inline-block', props.className)}
            variants={VALUE_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={SPRING_TRANSITION}
          >
            {props.value}
          </motion.span>
        )}
      </AnimatePresence>
      <Button
        variant="ghost"
        size="equal"
        roundness="full"
        className="size-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        onClick={hideNumbers.toggle}
        prefixIcon={hideNumbers.isHidden ? EyeIcon : EyeSlashIcon}
        prefixIconProps={{ className: 'size-3.5 text-text-tertiary', weight: 'duotone' }}
      />
    </span>
  );
}
