import type { ReactNode } from 'react';
import type { HideNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

interface SensitiveValueProps {
  value: ReactNode;
  className?: string;
  as?: 'span' | 'p';
  hideNumbers: HideNumbersState;
}

const MASK = '●●●●●';

const SPRING = {
  type: 'spring' as const,
  stiffness: 560,
  damping: 42,
  mass: 0.5
};

const VALUE_VARIANTS = {
  revealed: { opacity: 1, y: 0 },
  obscured: { opacity: 0, y: 8 }
};

const MASK_VARIANTS = {
  revealed: { opacity: 0, y: -8 },
  obscured: { opacity: 1, y: 0 }
};

const STACK_CELL =
  'col-start-1 row-start-1 [grid-area:stack] inline-block whitespace-pre';

export function SensitiveValue(props: SensitiveValueProps) {
  const Tag = props.as ?? 'span';
  const phase = props.hideNumbers.isHidden ? 'obscured' : 'revealed';

  if (!props.hideNumbers.hideByDefault) {
    return <Tag className={props.className}>{props.value}</Tag>;
  }

  return (
    <Tag className={props.className}>
      <span className="relative inline-grid align-baseline [grid-template-areas:'stack'] [font-variant-numeric:tabular-nums]">
        <motion.span
          className={cn(
            STACK_CELL,
            'relative z-0',
            props.hideNumbers.isHidden && 'select-none'
          )}
          variants={VALUE_VARIANTS}
          initial={false}
          animate={phase}
          transition={SPRING}
        >
          {props.value}
        </motion.span>
        <motion.span
          className={cn(
            STACK_CELL,
            'pointer-events-none relative z-10 select-none tracking-[0.12em]'
          )}
          variants={MASK_VARIANTS}
          initial={false}
          animate={phase}
          transition={SPRING}
        >
          {MASK}
        </motion.span>
      </span>
    </Tag>
  );
}
