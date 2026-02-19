import * as React from 'react';
import { useTranslation } from 'react-i18next';
import type { UseDateTimePickerReturn } from '@/hooks/common/date-time-picker';
import { cn } from '@/utils/common/cn';

interface ClockFaceProps {
  dateTimePicker: UseDateTimePickerReturn;
}

export function ClockFace(props: ClockFaceProps) {
  const { t } = useTranslation();
  const isDraggingRef = React.useRef(false);

  const getAngleFromEvent = React.useCallback(
    (clientX: number, clientY: number): number => {
      const clockEl = props.dateTimePicker.clockRef.current;
      if (!clockEl) return 0;
      const rect = clockEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = clientX - centerX;
      const deltaY = clientY - centerY;
      let angle = Math.atan2(deltaX, -deltaY) * (180 / Math.PI);
      if (angle < 0) angle += 360;

      return angle;
    },
    [props.dateTimePicker.clockRef]
  );

  const updateTimeFromAngle = React.useCallback(
    (angle: number) => {
      props.dateTimePicker.setTimeFromAngle(
        angle,
        props.dateTimePicker.selectionMode
      );
    },
    [props.dateTimePicker]
  );

  const handleMouseDown = React.useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      isDraggingRef.current = true;
      const angle = getAngleFromEvent(e.clientX, e.clientY);
      updateTimeFromAngle(angle);
    },
    [getAngleFromEvent, updateTimeFromAngle]
  );

  const handleMouseMove = React.useCallback(
    (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const angle = getAngleFromEvent(e.clientX, e.clientY);
      updateTimeFromAngle(angle);
    },
    [getAngleFromEvent, updateTimeFromAngle]
  );

  const handleMouseUp = React.useCallback(() => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (props.dateTimePicker.selectionMode === 'hour') {
      props.dateTimePicker.setSelectionMode('minute');
    }
  }, [props.dateTimePicker]);

  React.useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const handleTouchStart = React.useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      isDraggingRef.current = true;
      const touch = e.touches[0];
      const angle = getAngleFromEvent(touch.clientX, touch.clientY);
      updateTimeFromAngle(angle);
    },
    [getAngleFromEvent, updateTimeFromAngle]
  );

  const handleTouchMove = React.useCallback(
    (e: TouchEvent) => {
      if (!isDraggingRef.current) return;
      const touch = e.touches[0];
      const angle = getAngleFromEvent(touch.clientX, touch.clientY);
      updateTimeFromAngle(angle);
    },
    [getAngleFromEvent, updateTimeFromAngle]
  );

  const handleTouchEnd = React.useCallback(() => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (props.dateTimePicker.selectionMode === 'hour') {
      props.dateTimePicker.setSelectionMode('minute');
    }
  }, [props.dateTimePicker]);

  React.useEffect(() => {
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleTouchMove, handleTouchEnd]);

  const getIndicatorPosition = () => {
    const isHourMode = props.dateTimePicker.selectionMode === 'hour';
    const value = isHourMode
      ? props.dateTimePicker.hours % 12 || 12
      : props.dateTimePicker.minutes;
    const angleIndex = isHourMode ? (value === 12 ? 0 : value) : value / 5;
    const angle = (angleIndex * 30 - 90) * (Math.PI / 180);
    const radius = 70;
    const x = 90 + radius * Math.cos(angle);
    const y = 90 + radius * Math.sin(angle);

    return { x, y };
  };

  const renderNumbers = (options?: {
    excludeSelected?: boolean;
    onlySelected?: boolean;
    fillClass?: string;
  }) => {
    const isHourMode = props.dateTimePicker.selectionMode === 'hour';

    return [...Array(12)]
      .map((_, i) => {
        const value = isHourMode ? (i === 0 ? 12 : i) : i * 5;
        const angle = (i * 30 - 90) * (Math.PI / 180);
        const radius = 70;
        const x = 96 + radius * Math.cos(angle);
        const y = 96 + radius * Math.sin(angle);

        const isSelected = isHourMode
          ? (props.dateTimePicker.hours % 12 || 12) === value
          : props.dateTimePicker.minutes === value;

        if (options?.excludeSelected && isSelected) return null;
        if (options?.onlySelected && !isSelected) return null;

        const fillClass = options?.fillClass
          ? options.fillClass
          : isSelected
            ? 'fill-primary-foreground'
            : 'fill-muted-foreground';

        return (
          <text
            key={value}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            className={cn(
              'text-sm font-medium pointer-events-none select-none',
              fillClass
            )}
          >
            {isHourMode ? value : value.toString().padStart(2, '0')}
          </text>
        );
      })
      .filter(Boolean);
  };

  const indicatorPos = getIndicatorPosition();
  const displayHours = (props.dateTimePicker.hours % 12 || 12)
    .toString()
    .padStart(2, '0');
  const displayMinutes = props.dateTimePicker.minutes
    .toString()
    .padStart(2, '0');

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-2 bg-muted/30 rounded-lg px-2 py-1.5">
        <div className="flex items-center">
          <button
            type="button"
            onMouseDown={() => props.dateTimePicker.setSelectionMode('hour')}
            className={cn(
              'w-12 h-10 flex items-center justify-center text-2xl font-semibold rounded-md transition-colors',
              props.dateTimePicker.selectionMode === 'hour'
                ? 'bg-primary/10 text-primary'
                : 'text-foreground hover:bg-muted'
            )}
          >
            {displayHours}
          </button>
          <span className="text-2xl font-light text-muted-foreground">:</span>
          <button
            type="button"
            onClick={() => props.dateTimePicker.setSelectionMode('minute')}
            className={cn(
              'w-12 h-10 flex items-center justify-center text-2xl font-semibold rounded-md transition-colors',
              props.dateTimePicker.selectionMode === 'minute'
                ? 'bg-primary/10 text-primary'
                : 'text-foreground hover:bg-muted'
            )}
          >
            {displayMinutes}
          </button>
        </div>
        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            className={cn(
              'px-1.5 py-0.5 text-xs font-medium rounded transition-colors',
              props.dateTimePicker.isAm
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-muted'
            )}
            onClick={() => props.dateTimePicker.toggleAmPm(true)}
          >
            {t('common.dateTimePicker.am')}
          </button>
          <button
            type="button"
            className={cn(
              'px-1.5 py-0.5 text-xs font-medium rounded transition-colors',
              !props.dateTimePicker.isAm
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-muted'
            )}
            onClick={() => props.dateTimePicker.toggleAmPm(false)}
          >
            {t('common.dateTimePicker.pm')}
          </button>
        </div>
      </div>
      <div
        ref={props.dateTimePicker.clockRef}
        className="relative w-48 h-48 rounded-full bg-muted/40 ring-1 ring-border/50 select-none cursor-pointer"
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
      >
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 192 192">
          <defs>
            <clipPath id="indicator-clip">
              <circle cx={indicatorPos.x + 6} cy={indicatorPos.y + 6} r="15" />
            </clipPath>
          </defs>
          {[...Array(60)].map((_, i) => {
            const angle = (i * 6 - 90) * (Math.PI / 180);
            const isMain = i % 5 === 0;
            const outerR = 94;
            const innerR = isMain ? 88 : 91;

            return (
              <line
                key={i}
                x1={96 + outerR * Math.cos(angle)}
                y1={96 + outerR * Math.sin(angle)}
                x2={96 + innerR * Math.cos(angle)}
                y2={96 + innerR * Math.sin(angle)}
                className={
                  isMain
                    ? 'stroke-muted-foreground/40'
                    : 'stroke-muted-foreground/20'
                }
                strokeWidth={isMain ? 1.5 : 1}
              />
            );
          })}
          {renderNumbers({ fillClass: 'fill-muted-foreground' })}
          <circle cx="96" cy="96" r="3" className="fill-primary" />
          <line
            x1="96"
            y1="96"
            x2={indicatorPos.x + 6}
            y2={indicatorPos.y + 6}
            stroke="currentColor"
            strokeWidth="2"
            className="text-primary"
          />
          <circle
            cx={indicatorPos.x + 6}
            cy={indicatorPos.y + 6}
            r="15"
            className="fill-primary"
          />
          <g clipPath="url(#indicator-clip)">
            {renderNumbers({ fillClass: 'fill-primary-foreground' })}
          </g>
        </svg>
      </div>
    </div>
  );
}
