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

export function SegmentedProgress(props: SegmentedProgressProps) {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const colorDotRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const activeBarRef = useRef<HTMLDivElement | null>(null);
  const rafIdRef = useRef(0);

  const total = props.segments.reduce((sum, segment) => sum + segment.value, 0);
  const gap = props.gap ?? 'gap-1';
  const showTooltip = props.showTooltip ?? true;

  const handleMouseMove = useCallback(
    (e: React.MouseEvent, segment: Segment, barEl: HTMLDivElement) => {
      if (!showTooltip) return;

      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = requestAnimationFrame(() => {
        if (activeBarRef.current && activeBarRef.current !== barEl) {
          activeBarRef.current.style.filter = 'brightness(1)';
        }
        activeBarRef.current = barEl;
        barEl.style.filter = 'brightness(1.25)';

        const el = tooltipRef.current;
        if (!el) return;

        if (colorDotRef.current) {
          colorDotRef.current.style.backgroundColor = segment.color;
        }
        if (valueRef.current) {
          valueRef.current.textContent = String(segment.value);
        }
        if (labelRef.current) {
          labelRef.current.textContent = segment.label ?? '';
          labelRef.current.style.display = segment.label ? '' : 'none';
        }

        el.style.left = `${e.clientX}px`;
        el.style.top = `${e.clientY - 32}px`;
        el.style.transform = 'translateX(-50%)';
        el.style.opacity = '1';
      });
    },
    [showTooltip]
  );

  const handleMouseLeave = useCallback(() => {
    cancelAnimationFrame(rafIdRef.current);
    if (activeBarRef.current) {
      activeBarRef.current.style.filter = 'brightness(1)';
      activeBarRef.current = null;
    }
    if (tooltipRef.current) tooltipRef.current.style.opacity = '0';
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
        {props.segments.map((segment, index) => {
          const percentage = (segment.value / total) * 100;
          if (percentage === 0) return null;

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
                onMouseMove: (e: React.MouseEvent<HTMLDivElement>) => {
                  const barEl = e.currentTarget
                    .firstElementChild as HTMLDivElement;
                  if (barEl) handleMouseMove(e, segment, barEl);
                }
              })}
            >
              <div
                className="w-full rounded-sm h-2.5"
                style={{
                  backgroundColor: segment.color,
                  transition: 'filter 75ms ease-out'
                }}
              />
            </div>
          );
        })}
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
