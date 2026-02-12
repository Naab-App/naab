import { useCallback, useEffect, useRef, useState } from 'react';

import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';

import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common';

type SortDirection = 'asc' | 'desc' | false;

interface AnimatedSortIconProps {
  direction: SortDirection;
  onTransitionComplete?: () => void;
}

const ACTIVE_TRANSITION = {
  type: 'spring',
  stiffness: 600,
  damping: 40,
  mass: 0.7
} as const;
const STACK_TRANSITION = {
  duration: 0.18,
  ease: [0.22, 1, 0.36, 1] as const
};
const INSTANT_TRANSITION = { duration: 0 } as const;
const ACTIVE_NEUTRAL_SCALE = 0.75;
const STACK_OFFSET = 3;

export function AnimatedSortIcon(props: AnimatedSortIconProps) {
  const [isNeutralCanonical, setIsNeutralCanonical] = useState(
    props.direction === false
  );
  const [isSilentSwap, setIsSilentSwap] = useState(false);
  const previousDirectionRef = useRef<SortDirection>(props.direction);
  const lastSortedDirectionRef = useRef<'asc' | 'desc'>(
    props.direction === 'asc' ? 'asc' : 'desc'
  );
  const completionDirectionRef = useRef<SortDirection>(props.direction);
  const systemReducedMotion = useReducedMotion();
  const appReduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const shouldReduceMotion = appReduceMotion || systemReducedMotion;
  const isNeutral = props.direction === false;
  const directionForActive = isNeutral
    ? isNeutralCanonical
      ? 'desc'
      : lastSortedDirectionRef.current
    : props.direction;
  const activeRotation = directionForActive === 'asc' ? 180 : 0;
  const activeNeutralY = directionForActive === 'asc' ? -STACK_OFFSET : STACK_OFFSET;
  const shouldShowBottomCarryArrow =
    isNeutral && !isNeutralCanonical && directionForActive === 'asc';
  const activeTransition = shouldReduceMotion
    ? INSTANT_TRANSITION
    : isSilentSwap
      ? INSTANT_TRANSITION
    : ACTIVE_TRANSITION;
  const stackTransition = shouldReduceMotion
    ? INSTANT_TRANSITION
    : isSilentSwap
      ? INSTANT_TRANSITION
    : STACK_TRANSITION;

  useEffect(() => {
    if (props.direction !== false) {
      lastSortedDirectionRef.current = props.direction;
      setIsNeutralCanonical(false);
    } else if (previousDirectionRef.current !== false) {
      setIsNeutralCanonical(false);
    }
    previousDirectionRef.current = props.direction;
  }, [props.direction]);

  useEffect(() => {
    if (!isSilentSwap) {
      return;
    }
    const frameId = requestAnimationFrame(() => {
      setIsSilentSwap(false);
    });
    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [isSilentSwap]);

  useEffect(() => {
    if (!shouldReduceMotion) {
      completionDirectionRef.current = props.direction;
      return;
    }
    if (completionDirectionRef.current !== props.direction) {
      props.onTransitionComplete?.();
    }
    completionDirectionRef.current = props.direction;
    if (props.direction === false) {
      setIsNeutralCanonical(true);
      setIsSilentSwap(false);
    }
  }, [shouldReduceMotion, props.direction, props.onTransitionComplete]);

  const handleActiveAnimationComplete = useCallback(() => {
    if (shouldReduceMotion) {
      return;
    }
    if (isNeutral && !isNeutralCanonical) {
      setIsSilentSwap(true);
      setIsNeutralCanonical(true);
      props.onTransitionComplete?.();
      return;
    }
    if (!isNeutral) {
      props.onTransitionComplete?.();
    }
  }, [
    shouldReduceMotion,
    isNeutral,
    isNeutralCanonical,
    props.onTransitionComplete
  ]);

  return (
    <span
      aria-hidden
      className="relative inline-flex size-4 shrink-0 items-center justify-center overflow-hidden"
    >
      <motion.span
        className="absolute inset-0 flex items-center justify-center text-text-tertiary/70"
        initial={false}
        animate={{
          opacity: isNeutral ? (isNeutralCanonical ? 0 : 1) : 1,
          rotate: activeRotation,
          scale: isNeutral ? ACTIVE_NEUTRAL_SCALE : 1,
          y: isNeutral ? activeNeutralY : 0
        }}
        transition={activeTransition}
        onAnimationComplete={handleActiveAnimationComplete}
      >
        <CaretDownIcon className="size-4" weight="bold" />
        <motion.span
          className="absolute inset-0 flex items-center justify-center text-text-primary"
          initial={false}
          animate={{ opacity: isNeutral ? 0 : 1 }}
          transition={activeTransition}
        >
          <CaretDownIcon className="size-4" weight="bold" />
        </motion.span>
      </motion.span>
      <motion.span
        className="absolute inset-0 text-text-tertiary/70"
        initial={false}
        animate={{
          opacity: isNeutral ? (isNeutralCanonical ? 1 : 0) : 0
        }}
        transition={stackTransition}
      >
        <span
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `translateY(${-STACK_OFFSET}px)` }}
        >
          <CaretUpIcon className="size-3" weight="bold" />
        </span>
        <span
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `translateY(${STACK_OFFSET}px)` }}
        >
          <CaretDownIcon className="size-3" weight="bold" />
        </span>
      </motion.span>
      <motion.span
        className="absolute inset-0 flex items-center justify-center text-text-tertiary/70"
        initial={false}
        animate={{
          opacity: shouldShowBottomCarryArrow ? 1 : 0,
          scale: shouldShowBottomCarryArrow ? 1 : 0.9,
          y: STACK_OFFSET
        }}
        transition={stackTransition}
      >
        <CaretDownIcon className="size-3" weight="bold" />
      </motion.span>
    </span>
  );
}
