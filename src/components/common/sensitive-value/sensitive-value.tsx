import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { HideNumbersState } from '@/components/common/sensitive-section/sensitive-section.types';
import { useSensitiveNumbers } from '@/hooks/common/sensitive-numbers';
import { useUserPreferencesStore } from '@/stores/user-preferences';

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

const INSTANT_TRANSITION = { duration: 0 };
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

const REDUCED_VALUE_VARIANTS = {
  revealed: { opacity: 1 },
  obscured: { opacity: 0 }
};

const REDUCED_MASK_VARIANTS = {
  obscured: { opacity: 1 },
  revealed: { opacity: 0 }
};

const REDUCED_VEIL_VARIANTS = {
  obscured: { opacity: 0.2 },
  revealed: { opacity: 0 }
};

export function SensitiveValue(props: SensitiveValueProps) {
  const sensitiveNumbers = useSensitiveNumbers();
  const hideNumbers = props.hideNumbers ?? sensitiveNumbers;
  const Tag = props.as ?? 'span';
  const systemReducedMotion = useReducedMotion();
  const appReduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const shouldReduceMotion = appReduceMotion || systemReducedMotion;
  const phase = hideNumbers.isHidden ? 'obscured' : 'revealed';

  if (!hideNumbers.hideByDefault) {
    return <Tag className={props.className}>{props.value}</Tag>;
  }

  const transition = shouldReduceMotion ? INSTANT_TRANSITION : SWAP_TRANSITION;
  const veilTransition = shouldReduceMotion
    ? INSTANT_TRANSITION
    : VEIL_TRANSITION;
  const valueVariants = shouldReduceMotion
    ? REDUCED_VALUE_VARIANTS
    : VALUE_VARIANTS;
  const maskVariants = shouldReduceMotion
    ? REDUCED_MASK_VARIANTS
    : MASK_VARIANTS;
  const veilVariants = shouldReduceMotion
    ? REDUCED_VEIL_VARIANTS
    : VEIL_VARIANTS;

  return (
    <Tag className={props.className}>
      <span className="relative inline-grid align-baseline [grid-template-areas:'stack'] [font-variant-numeric:tabular-nums]">
        <motion.span
          className={`relative z-0 col-start-1 row-start-1 [grid-area:stack] inline-block whitespace-pre${
            hideNumbers.isHidden ? ' select-none' : ''
          }`}
          aria-hidden={hideNumbers.isHidden}
          variants={valueVariants}
          initial={false}
          animate={phase}
          transition={transition}
        >
          {props.value}
        </motion.span>
        <motion.span
          className="pointer-events-none relative z-10 col-start-1 row-start-1 [grid-area:stack] inline-block select-none whitespace-pre tracking-[0.12em]"
          aria-hidden={!hideNumbers.isHidden}
          variants={maskVariants}
          initial={false}
          animate={phase}
          transition={transition}
        >
          {STATIC_MASK}
        </motion.span>
        <motion.span
          className="pointer-events-none relative z-20 col-start-1 row-start-1 [grid-area:stack] block min-h-[1em] rounded-[0.3em]"
          aria-hidden
          variants={veilVariants}
          initial={false}
          animate={phase}
          transition={veilTransition}
        />
      </span>
    </Tag>
  );
}
