import type { ReactNode } from 'react';
import type { HideNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { motion } from 'motion/react';
import { useSensitiveNumbers } from '@/hooks/common/sensitive-numbers';
import { cn } from '@/utils/common/cn';

interface SensitiveValueProps {
  value: ReactNode;
  className?: string;
  as?: 'span' | 'p';
  hideNumbers?: HideNumbersState;
}

const STATIC_MASK = '●●●●●';

const SWAP_TRANSITION = {
  type: 'spring' as const,
  stiffness: 560,
  damping: 42,
  mass: 0.5
};

const VEIL_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1] as const
};

const VALUE_VARIANTS = {
  revealed: { opacity: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)' },
  obscured: {
    opacity: 0,
    y: 10,
    scale: 0.985,
    clipPath: 'inset(0% 0% 100% 0%)'
  }
};

const MASK_VARIANTS = {
  obscured: { opacity: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)' },
  revealed: {
    opacity: 0,
    y: -10,
    scale: 1.015,
    clipPath: 'inset(100% 0% 0% 0%)'
  }
};

const VEIL_VARIANTS = {
  obscured: { opacity: 0.26, x: '0%', scaleX: 1 },
  revealed: { opacity: 0, x: '18%', scaleX: 0.84 }
};

export function SensitiveValue(props: SensitiveValueProps) {
  const sensitiveNumbers = useSensitiveNumbers();
  const hideNumbers = props.hideNumbers ?? sensitiveNumbers;
  const Tag = props.as ?? 'span';
  const phase = hideNumbers.isHidden ? 'obscured' : 'revealed';

  if (!hideNumbers.hideByDefault) {
    return <Tag className={props.className}>{props.value}</Tag>;
  }

  return (
    <Tag className={props.className}>
      <span className="relative inline-grid align-baseline [grid-template-areas:'stack'] [font-variant-numeric:tabular-nums]">
        <motion.span
          className={cn(
            'relative z-0 col-start-1 row-start-1 [grid-area:stack] inline-block whitespace-pre',
            hideNumbers.isHidden && 'select-none'
          )}
          variants={VALUE_VARIANTS}
          initial={false}
          animate={phase}
          transition={SWAP_TRANSITION}
        >
          {props.value}
        </motion.span>
        <motion.span
          className="pointer-events-none relative z-10 col-start-1 row-start-1 [grid-area:stack] inline-block select-none whitespace-pre tracking-[0.12em]"
          variants={MASK_VARIANTS}
          initial={false}
          animate={phase}
          transition={SWAP_TRANSITION}
        >
          {STATIC_MASK}
        </motion.span>
        <motion.span
          className="pointer-events-none relative z-20 col-start-1 row-start-1 [grid-area:stack] block min-h-[1em] rounded-[0.3em]"
          variants={VEIL_VARIANTS}
          initial={false}
          animate={phase}
          transition={VEIL_TRANSITION}
        />
      </span>
    </Tag>
  );
}
