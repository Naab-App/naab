import { useCallback, useMemo, useState } from 'react';

import type { PanInfo } from 'framer-motion';
import { motion } from 'framer-motion';

import type { ScheduleAppointment } from '@/hooks/pages/_app/schedule';
import { AppointmentCard } from '@/pages/_app/schedule/components/appointment-card';
import { cn } from '@/utils/common';

interface SwipeableCardStackProps {
  appointments: ScheduleAppointment[];
}

const SWIPE_DISTANCE_THRESHOLD = 80;
const SWIPE_VELOCITY_THRESHOLD = 300;
const MAX_VISIBLE_CARDS = 3;

const CARD_Y_OFFSET = 14;

const CARD_STACK_TRANSITION = {
  type: 'spring',
  stiffness: 520,
  damping: 42,
  mass: 0.9
} as const;

export function SwipeableCardStack(props: SwipeableCardStackProps) {
  const total = props.appointments.length;
  const [activeIndex, setActiveIndex] = useState(0);

  const visibleCount = Math.min(MAX_VISIBLE_CARDS, total);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const shouldAdvance =
        info.velocity.x < -SWIPE_VELOCITY_THRESHOLD ||
        info.offset.x < -SWIPE_DISTANCE_THRESHOLD;

      if (shouldAdvance) {
        handleNext();
      }
    },
    [handleNext]
  );

  const visibleAppointments = useMemo(() => {
    return Array.from({ length: visibleCount }, (_, offset) => {
      const index = (activeIndex + offset) % total;
      return {
        appointment: props.appointments[index],
        offset
      };
    });
  }, [activeIndex, props.appointments, total, visibleCount]);

  return (
    <div className="w-full">
      <div
        className="grid"
        style={{ paddingBottom: (visibleCount - 1) * CARD_Y_OFFSET }}
      >
        {visibleAppointments
          .slice()
          .reverse()
          .map(({ appointment, offset }) => {
            const translateY = offset * CARD_Y_OFFSET;
            const scale = 1 - offset * 0.04;
            const opacity = 1 - offset * 0.12;
            const isTop = offset === 0;

            return (
              <motion.div
                key={appointment.id}
                className={cn(
                  'col-start-1 row-start-1',
                  !isTop && 'pointer-events-none'
                )}
                style={{
                  zIndex: visibleCount - offset,
                  touchAction: isTop ? 'pan-y' : undefined
                }}
                animate={{ y: translateY, scale, opacity }}
                transition={CARD_STACK_TRANSITION}
                drag={isTop ? 'x' : false}
                dragConstraints={isTop ? { left: 0, right: 0 } : undefined}
                dragElastic={isTop ? { left: 0.6, right: 0.2 } : undefined}
                onDragEnd={isTop ? handleDragEnd : undefined}
                whileDrag={isTop ? { scale: 1.02 } : undefined}
              >
                <AppointmentCard appointment={appointment} />
              </motion.div>
            );
          })}
      </div>

      {total > 1 && (
        <div className="mt-2 flex justify-center gap-1.5">
          {props.appointments.map((_item, index) => (
            <div
              key={index}
              className={cn(
                'size-1.5 rounded-full transition-colors',
                index === activeIndex ? 'bg-primary' : 'bg-border-default/70'
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
