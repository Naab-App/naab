import { useCallback, useMemo, useRef, useState } from 'react';

import type { PanInfo } from 'framer-motion';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';

import { useDirection } from '@/hooks/common';
import type { ScheduleAppointment } from '@/hooks/pages/_app/schedule';
import { AppointmentCard } from '@/pages/_app/schedule/components/appointment-card';
import { cn } from '@/utils/common';

interface SwipeableCardStackProps {
  appointments: ScheduleAppointment[];
}

const SWIPE_PROGRESS_DISTANCE = 300;
const SWIPE_TRIGGER_DISTANCE = 140;
const SWIPE_VELOCITY_THRESHOLD = 300;
const MAX_VISIBLE_CARDS = 3;

const OFFSCREEN_DISTANCE = 520;
const MAX_DRAG_DISTANCE = 360;

const CARD_Y_OFFSET = 14;
const SCALE_STEP = 0.04;
const OPACITY_STEP = 0.12;

const CARD_STACK_TRANSITION = {
  type: 'spring',
  stiffness: 420,
  damping: 44,
  mass: 1.05
} as const;

export function SwipeableCardStack(props: SwipeableCardStackProps) {
  const total = props.appointments.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const isAnimatingRef = useRef(false);

  const direction = useDirection();
  const advanceSign = direction === 'rtl' ? 1 : -1;

  const swipeX = useMotionValue(0);
  const progress = useTransform(swipeX, (x) => {
    const signed = x * advanceSign;
    if (signed <= 0) return 0;
    return Math.min(signed / SWIPE_PROGRESS_DISTANCE, 1);
  });

  const y1 = useTransform(progress, [0, 1], [CARD_Y_OFFSET, 0]);
  const scale1 = useTransform(progress, [0, 1], [1 - SCALE_STEP, 1]);
  const opacity1 = useTransform(progress, [0, 1], [1 - OPACITY_STEP, 1]);

  const y2 = useTransform(progress, [0, 1], [CARD_Y_OFFSET * 2, CARD_Y_OFFSET]);
  const scale2 = useTransform(
    progress,
    [0, 1],
    [1 - SCALE_STEP * 2, 1 - SCALE_STEP]
  );
  const opacity2 = useTransform(
    progress,
    [0, 1],
    [1 - OPACITY_STEP * 2, 1 - OPACITY_STEP]
  );

  const y3 = useTransform(
    progress,
    [0, 1],
    [CARD_Y_OFFSET * 3, CARD_Y_OFFSET * 2]
  );
  const scale3 = useTransform(
    progress,
    [0, 1],
    [1 - SCALE_STEP * 3, 1 - SCALE_STEP * 2]
  );

  const opacity2Ghost = useTransform(progress, [0, 1], [0, 1 - OPACITY_STEP]);
  const opacity3Ghost = useTransform(
    progress,
    [0, 1],
    [0, 1 - OPACITY_STEP * 2]
  );

  const visibleCount = Math.min(MAX_VISIBLE_CARDS, total);
  const renderCount = total > 1 ? visibleCount + 1 : 1;

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const animateBackToCenter = useCallback(() => {
    animate(swipeX, 0, CARD_STACK_TRANSITION);
  }, [swipeX]);

  const animateAwayAndAdvance = useCallback(() => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    animate(swipeX, advanceSign * OFFSCREEN_DISTANCE, {
      ...CARD_STACK_TRANSITION,
      onComplete: () => {
        swipeX.set(0);
        handleNext();
        isAnimatingRef.current = false;
      }
    });
  }, [advanceSign, handleNext, swipeX]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (isAnimatingRef.current) return;

      const velocity = info.velocity.x * advanceSign;
      const offset = info.offset.x * advanceSign;
      const shouldAdvance =
        velocity > SWIPE_VELOCITY_THRESHOLD || offset > SWIPE_TRIGGER_DISTANCE;

      if (!shouldAdvance) {
        animateBackToCenter();
        return;
      }

      animateAwayAndAdvance();
    },
    [advanceSign, animateAwayAndAdvance, animateBackToCenter]
  );

  const visibleAppointments = useMemo(() => {
    return Array.from({ length: renderCount }, (_, offset) => {
      const index = (activeIndex + offset) % total;
      return {
        appointment: props.appointments[index],
        offset
      };
    });
  }, [activeIndex, props.appointments, renderCount, total]);

  return (
    <div className="w-full">
      <div
        className="grid"
        style={{ paddingBottom: (renderCount - 1) * CARD_Y_OFFSET }}
      >
        {visibleAppointments
          .slice()
          .reverse()
          .map(({ appointment, offset }) => {
            const isTop = offset === 0;
            const isGhost = total > 1 && offset === visibleCount;

            const baseY = offset * CARD_Y_OFFSET;
            const baseScale = 1 - offset * SCALE_STEP;
            const baseOpacity = 1 - offset * OPACITY_STEP;

            const stackStyle =
              offset === 1
                ? { y: y1, scale: scale1, opacity: opacity1 }
                : offset === 2
                  ? {
                      y: y2,
                      scale: scale2,
                      opacity: isGhost ? opacity2Ghost : opacity2
                    }
                  : offset === 3
                    ? { y: y3, scale: scale3, opacity: opacity3Ghost }
                    : { y: baseY, scale: baseScale, opacity: baseOpacity };

            return (
              <motion.div
                key={`${appointment.id}-${offset}`}
                className={cn(
                  'col-start-1 row-start-1',
                  !isTop && 'pointer-events-none'
                )}
                style={{
                  zIndex: visibleCount - offset,
                  touchAction: isTop ? 'pan-y' : undefined,
                  ...(isTop
                    ? { x: swipeX, y: 0, scale: 1, opacity: 1 }
                    : stackStyle)
                }}
                drag={isTop ? 'x' : false}
                dragConstraints={
                  isTop
                    ? { left: -MAX_DRAG_DISTANCE, right: MAX_DRAG_DISTANCE }
                    : undefined
                }
                dragElastic={isTop ? 0 : undefined}
                dragMomentum={false}
                onDragEnd={isTop ? handleDragEnd : undefined}
                transition={CARD_STACK_TRANSITION}
                whileDrag={isTop ? { scale: 1.02 } : undefined}
              >
                <AppointmentCard appointment={appointment} />
              </motion.div>
            );
          })}
      </div>
    </div>
  );
}
