import { useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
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

function syncTooltip(
  tooltip: HTMLDivElement,
  refs: {
    colorDot: HTMLDivElement | null;
    value: HTMLSpanElement | null;
    label: HTMLSpanElement | null;
  },
  segment: Segment,
  clientX: number,
  clientY: number
) {
  if (refs.colorDot) {
    refs.colorDot.style.backgroundColor = segment.color;
  }
  if (refs.value) {
    refs.value.textContent = String(segment.value);
  }
  if (refs.label) {
    refs.label.textContent = segment.label ?? '';
    refs.label.style.display = segment.label ? '' : 'none';
  }
  tooltip.style.left = `${clientX}px`;
  tooltip.style.top = `${clientY - 32}px`;
  tooltip.style.transform = 'translateX(-50%)';
  tooltip.style.opacity = '1';
}

export function SegmentedProgress(props: SegmentedProgressProps) {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const colorDotRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const rafIdRef = useRef(0);

  const total = props.segments.reduce((sum, segment) => sum + segment.value, 0);
  const gap = props.gap ?? 'gap-1';
  const showTooltip = props.showTooltip ?? true;

  const handleSegmentPointer = useCallback(
    (e: React.MouseEvent, segment: Segment) => {
      if (!showTooltip) return;

      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = requestAnimationFrame(() => {
        const tooltip = tooltipRef.current;
        if (!tooltip) return;

        syncTooltip(
          tooltip,
          {
            colorDot: colorDotRef.current,
            value: valueRef.current,
            label: labelRef.current
          },
          segment,
          e.clientX,
          e.clientY
        );
      });
    },
    [showTooltip]
  );

  const handleMouseLeave = useCallback(() => {
    cancelAnimationFrame(rafIdRef.current);
    if (tooltipRef.current) {
      tooltipRef.current.style.opacity = '0';
    }
  }, []);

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
        {props.segments
          .filter((segment) => segment.value > 0)
          .map((segment) => (
            <div
              key={`${segment.color}-${segment.label ?? ''}`}
              className={cn(
                'group py-2',
                showTooltip
                  ? 'cursor-pointer'
                  : 'cursor-default pointer-events-none'
              )}
              style={{
                flex: `${segment.value} 1 0%`,
                minWidth: '6%'
              }}
              onMouseMove={
                showTooltip
                  ? (e) => handleSegmentPointer(e, segment)
                  : undefined
              }
            >
              <div
                className={cn(
                  'w-full rounded-sm h-2.5 transition-[filter] duration-75 ease-out',
                  showTooltip && 'group-hover:brightness-125'
                )}
                style={{ backgroundColor: segment.color }}
              />
            </div>
          ))}
      </div>
      {showTooltip &&
        createPortal(
          <div
            ref={tooltipRef}
            className="pointer-events-none fixed z-50 rounded-md bg-background-surface px-2.5 py-1.5 text-xs shadow-md border border-border"
            style={{ opacity: 0, transition: 'opacity 50ms ease-out' }}
          >
            <div className="flex items-center gap-x-2">
              <div
                ref={colorDotRef}
                className="size-2.5 rounded-sm shrink-0"
                style={{ transition: 'background-color 75ms ease-out' }}
              />
              <div className="flex items-center gap-x-1 whitespace-nowrap">
                <span
                  ref={valueRef}
                  className="text-popover-foreground font-medium"
                />
                <span ref={labelRef} className="text-muted-foreground" />
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
