import type { ReactNode } from 'react';
import type { SensitiveNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { motion } from 'motion/react';
import { isSensitiveNumbersEnabled } from '@/components/common/sensitive-section/sensitive-section-utils';
import {
  SENSITIVE_VALUE_MASK_VARIANTS,
  SENSITIVE_VALUE_STATIC_MASK,
  SENSITIVE_VALUE_SWAP_TRANSITION,
  SENSITIVE_VALUE_VARIANTS,
  SENSITIVE_VALUE_VEIL_TRANSITION,
  SENSITIVE_VALUE_VEIL_VARIANTS
} from '@/components/common/sensitive-section/sensitive-value-motion';
import { useSensitiveNumbers } from '@/hooks/common/sensitive-numbers';
import { cn } from '@/utils/common/cn';

interface SensitiveValueProps {
  value: ReactNode;
  className?: string;
  as?: 'span' | 'p';
  sensitiveNumbers?: SensitiveNumbersState;
}

export function SensitiveValue(props: SensitiveValueProps) {
  const sensitiveNumbers = useSensitiveNumbers();
  const activeSensitiveNumbers = props.sensitiveNumbers ?? sensitiveNumbers;
  const Tag = props.as ?? 'span';
  const phase = activeSensitiveNumbers.isHidden ? 'obscured' : 'revealed';

  if (!isSensitiveNumbersEnabled(activeSensitiveNumbers)) {
    return <Tag className={props.className}>{props.value}</Tag>;
  }

  return (
    <Tag className={props.className}>
      <span className="relative inline-grid align-baseline [grid-template-areas:'stack'] [font-variant-numeric:tabular-nums]">
        <motion.span
          className={cn(
            'relative z-0 col-start-1 row-start-1 [grid-area:stack] inline-block whitespace-pre',
            activeSensitiveNumbers.isHidden && 'select-none'
          )}
          variants={SENSITIVE_VALUE_VARIANTS}
          initial={false}
          animate={phase}
          transition={SENSITIVE_VALUE_SWAP_TRANSITION}
        >
          {props.value}
        </motion.span>
        <motion.span
          className="pointer-events-none relative z-10 col-start-1 row-start-1 [grid-area:stack] inline-block select-none whitespace-pre tracking-[0.12em]"
          variants={SENSITIVE_VALUE_MASK_VARIANTS}
          initial={false}
          animate={phase}
          transition={SENSITIVE_VALUE_SWAP_TRANSITION}
        >
          {SENSITIVE_VALUE_STATIC_MASK}
        </motion.span>
        <motion.span
          className="pointer-events-none relative z-20 col-start-1 row-start-1 [grid-area:stack] block min-h-[1em] rounded-[0.3em]"
          variants={SENSITIVE_VALUE_VEIL_VARIANTS}
          initial={false}
          animate={phase}
          transition={SENSITIVE_VALUE_VEIL_TRANSITION}
        />
      </span>
    </Tag>
  );
}
