import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

interface Segment {
  value: number;
  color: string;
  label?: string;
}

interface SegmentedProgressProps {
  segments: Segment[];
  className?: string;
  gap?: string;
  showTooltip?: boolean;
}

interface TooltipState {
  segment: Segment;
  x: number;
  y: number;
}

export function SegmentedProgress(props: SegmentedProgressProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [displayedSegment, setDisplayedSegment] = useState<Segment | null>(
    null
  );
  const lastPosition = useRef({ x: 0, y: 0 });

  const total = props.segments.reduce((sum, segment) => sum + segment.value, 0);
  const gap = props.gap ?? 'gap-1';
  const showTooltip = props.showTooltip ?? true;

  const handleMouseMove = (e: React.MouseEvent, segment: Segment) => {
    if (!showTooltip) return;
    lastPosition.current = { x: e.clientX, y: e.clientY };
    setTooltip({ segment, x: e.clientX, y: e.clientY });
    setDisplayedSegment(segment);
  };

  const handleMouseLeave = () => {
    setTooltip(null);
    setHoveredIndex(null);
  };

  if (total === 0) {
    return (
      <div
        className={cn(
          'w-full rounded-sm bg-background-muted overflow-hidden h-2.5',
          props.className
        )}
      />
    );
  }

  return (
    <>
      <div
        className={cn('flex w-full -my-2', gap, props.className)}
        onMouseLeave={handleMouseLeave}
      >
        {props.segments.map((segment, index) => {
          const percentage = (segment.value / total) * 100;
          if (percentage === 0) return null;

          const isHovered = hoveredIndex === index;

          return (
            <div
              key={index}
              className={cn(
                'py-2',
                showTooltip
                  ? 'cursor-pointer'
                  : 'cursor-default pointer-events-none'
              )}
              style={{
                flex: `${segment.value} 1 0%`,
                minWidth: '6%'
              }}
              {...(showTooltip && {
                onMouseEnter: () => setHoveredIndex(index),
                onMouseMove: (e: React.MouseEvent) =>
                  handleMouseMove(e, segment)
              })}
            >
              <div
                className="w-full rounded-sm h-2.5"
                style={{
                  backgroundColor: segment.color,
                  filter:
                    showTooltip && isHovered
                      ? 'brightness(1.25)'
                      : 'brightness(1)',
                  transition: 'filter 75ms ease-out'
                }}
              />
            </div>
          );
        })}
      </div>
      {createPortal(
        <motion.div
          className="pointer-events-none fixed z-50 rounded-md bg-background-surface px-2.5 py-1.5 text-xs shadow-md border border-border"
          style={{
            left: tooltip?.x ?? lastPosition.current.x,
            top: (tooltip?.y ?? lastPosition.current.y) - 32
          }}
          initial={false}
          animate={{
            opacity: tooltip ? 1 : 0,
            y: tooltip ? 0 : 4
          }}
          transition={{ duration: 0.05, ease: 'easeOut' }}
        >
          <div className="flex items-center gap-x-2">
            <div
              className="size-2.5 rounded-sm"
              style={{
                backgroundColor: displayedSegment?.color ?? 'transparent',
                transition: 'background-color 100ms ease-out'
              }}
            />
            <div className="relative overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                {displayedSegment && (
                  <motion.div
                    key={`${displayedSegment.value}-${displayedSegment.label}`}
                    className="flex items-center gap-x-1 whitespace-nowrap"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.075, ease: 'easeOut' }}
                  >
                    <span className="text-popover-foreground font-medium">
                      {displayedSegment.value}
                    </span>
                    {displayedSegment.label && (
                      <span className="text-muted-foreground">
                        {displayedSegment.label}
                      </span>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>,
        document.body
      )}
    </>
  );
}
