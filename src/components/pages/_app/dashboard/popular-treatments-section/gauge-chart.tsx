import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useThrottler } from '@tanstack/react-pacer';
import { AnimatePresence, motion } from 'motion/react';

import type { GaugeSegment } from '@/hooks/pages/_app/dashboard';

interface GaugeChartProps {
  segments: GaugeSegment[];
  totalLabel: string;
  totalValue: number;
}

interface TooltipState {
  segment: GaugeSegment;
  x: number;
  y: number;
}

const ARC_START_ANGLE = 180;
const ARC_END_ANGLE = 360;
const ARC_TOTAL_DEGREES = ARC_END_ANGLE - ARC_START_ANGLE;
const GAP_DEGREES = 3;
const OUTER_RADIUS = 90;
const INNER_RADIUS = 62;
const CENTER_X = 100;
const CENTER_Y = 95;
const TOOLTIP_THROTTLE_MS = 16;

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
) {
  const angleRad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad)
  };
}

function describeArc(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
) {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, startAngle);

  const sweep = endAngle - startAngle;
  const largeArc = sweep > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerStart.x} ${innerStart.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerEnd.x} ${innerEnd.y}`,
    'Z'
  ].join(' ');
}

function EmptyGauge() {
  return (
    <div className="flex items-center justify-center h-full">
      <svg viewBox="0 0 200 120" className="w-full max-w-56">
        <path
          d={describeArc(
            CENTER_X,
            CENTER_Y,
            OUTER_RADIUS,
            INNER_RADIUS,
            ARC_START_ANGLE,
            ARC_END_ANGLE
          )}
          fill="var(--color-background-muted)"
        />
      </svg>
    </div>
  );
}

export function GaugeChart(props: GaugeChartProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [displayedSegment, setDisplayedSegment] = useState<GaugeSegment | null>(
    null
  );
  const lastPosition = useRef({ x: 0, y: 0 });
  const tooltipThrottler = useThrottler(
    (nextTooltip: TooltipState) => {
      setTooltip(nextTooltip);
      setDisplayedSegment(nextTooltip.segment);
    },
    {
      wait: TOOLTIP_THROTTLE_MS,
      leading: true,
      trailing: true
    },
    () => null
  );

  const segmentCount = props.segments.length;
  const totalGapDegrees =
    segmentCount > 1 ? GAP_DEGREES * (segmentCount - 1) : 0;
  const usableDegrees = ARC_TOTAL_DEGREES - totalGapDegrees;

  const arcs = useMemo(() => {
    let currentAngle = ARC_START_ANGLE;
    return props.segments.map((segment, index) => {
      const segmentDegrees = (segment.percentage / 100) * usableDegrees;
      const startAngle = currentAngle;
      const endAngle = currentAngle + segmentDegrees;
      currentAngle = endAngle + (index < segmentCount - 1 ? GAP_DEGREES : 0);
      return {
        segment,
        startAngle,
        endAngle,
        path: describeArc(
          CENTER_X,
          CENTER_Y,
          OUTER_RADIUS,
          INNER_RADIUS,
          startAngle,
          endAngle
        )
      };
    });
  }, [props.segments, usableDegrees, segmentCount]);

  const handleMouseMove = (e: React.MouseEvent, segment: GaugeSegment) => {
    lastPosition.current = { x: e.clientX, y: e.clientY };
    tooltipThrottler.maybeExecute({ segment, x: e.clientX, y: e.clientY });
  };

  const handleMouseLeave = () => {
    tooltipThrottler.cancel();
    setTooltip(null);
    setHoveredIndex(null);
  };

  if (props.segments.length === 0) {
    return <EmptyGauge />;
  }

  return (
    <>
      <div
        className="flex flex-col items-center"
        onMouseLeave={handleMouseLeave}
      >
        <svg viewBox="0 0 200 120" className="w-full max-w-56">
          <path
            d={describeArc(
              CENTER_X,
              CENTER_Y,
              OUTER_RADIUS,
              INNER_RADIUS,
              ARC_START_ANGLE,
              ARC_END_ANGLE
            )}
            fill="var(--color-background-muted)"
          />
          {arcs.map((arc, index) => (
            <path
              key={index}
              d={arc.path}
              fill={arc.segment.color}
              className="cursor-pointer"
              style={{
                filter:
                  hoveredIndex === index ? 'brightness(1.25)' : 'brightness(1)',
                transition: 'filter 150ms ease-out'
              }}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseMove={(e) => handleMouseMove(e, arc.segment)}
            />
          ))}
          <text
            x={CENTER_X}
            y={CENTER_Y - 10}
            textAnchor="middle"
            className="fill-text-tertiary text-[9px] font-medium uppercase tracking-wider"
          >
            {props.totalLabel}
          </text>
          <text
            x={CENTER_X}
            y={CENTER_Y + 8}
            textAnchor="middle"
            className="fill-text-primary text-base font-bold"
          >
            {props.totalValue.toLocaleString()}
          </text>
        </svg>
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
          transition={{ duration: 0.15, ease: 'easeOut' }}
        >
          <div className="flex items-center gap-x-2">
            <div
              className="size-2.5 rounded-sm"
              style={{
                backgroundColor: displayedSegment?.color ?? 'transparent',
                transition: 'background-color 200ms ease-out'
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
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                  >
                    <span className="text-popover-foreground font-medium">
                      {displayedSegment.percentage}%
                    </span>
                    <span className="text-muted-foreground">
                      {displayedSegment.label}
                    </span>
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
