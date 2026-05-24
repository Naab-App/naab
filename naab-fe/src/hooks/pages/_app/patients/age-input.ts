import {
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import { assignRef } from '@/utils/common/assign-ref';
import { shouldSkipInputContainerFocus } from '@/utils/common/input-adornment';

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const DIGITS_ONLY_REGEX = /\D/g;

const SEGMENT_ORDER = ['day', 'month', 'year'] as const;

const SEGMENT_MAX_LENGTH = {
  day: 2,
  month: 2,
  year: 4
} as const;

const MAX_MONTH = 12;
const FALLBACK_DAYS_IN_MONTH = 31;
const MONTHS_WITH_30_DAYS = new Set([4, 6, 9, 11]);

type AgeInputSegmentKey = (typeof SEGMENT_ORDER)[number];

interface AgeInputSegments {
  day: string;
  month: string;
  year: string;
}

const EMPTY_SEGMENTS: AgeInputSegments = { day: '', month: '', year: '' };

function parseIsoDateToSegments(
  value: string | null | undefined
): AgeInputSegments {
  if (!value) return EMPTY_SEGMENTS;
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) return EMPTY_SEGMENTS;

  return { year: match[1], month: match[2], day: match[3] };
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getMaxDaysInMonth(month: number, year: number | null): number {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return FALLBACK_DAYS_IN_MONTH;
  }
  if (month === 2) {
    if (year === null) return 29;

    return isLeapYear(year) ? 29 : 28;
  }
  if (MONTHS_WITH_30_DAYS.has(month)) return 30;

  return 31;
}

function getMonthContext(segments: AgeInputSegments): number | null {
  if (segments.month === '') return null;
  const monthNum = Number(segments.month);
  if (!Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
    return null;
  }

  return monthNum;
}

function getYearContext(segments: AgeInputSegments): number | null {
  if (segments.year.length !== 4) return null;
  const yearNum = Number(segments.year);
  if (!Number.isFinite(yearNum)) return null;

  return yearNum;
}

function clampSegmentValue(
  segmentKey: AgeInputSegmentKey,
  rawValue: string,
  segments: AgeInputSegments
): string {
  if (rawValue === '') return '';
  const num = Number(rawValue);
  if (!Number.isFinite(num)) return rawValue;

  if (segmentKey === 'month') {
    return num > MAX_MONTH ? String(MAX_MONTH) : rawValue;
  }
  if (segmentKey === 'day') {
    const monthNum = getMonthContext(segments);
    const yearNum = getYearContext(segments);
    const max =
      monthNum !== null
        ? getMaxDaysInMonth(monthNum, yearNum)
        : FALLBACK_DAYS_IN_MONTH;

    return num > max ? String(max).padStart(2, '0') : rawValue;
  }
  if (segmentKey === 'year') {
    const currentYear = new Date().getFullYear();

    return num > currentYear ? String(currentYear) : rawValue;
  }

  return rawValue;
}

function clampDayWithMonthAndYear(
  segments: AgeInputSegments
): AgeInputSegments {
  if (segments.day === '') return segments;
  const clampedDay = clampSegmentValue('day', segments.day, segments);
  if (clampedDay === segments.day) return segments;

  return { ...segments, day: clampedDay };
}

function formatSegmentsAsIsoDate(segments: AgeInputSegments): string | null {
  const { day, month, year } = segments;
  if (year.length !== 4 || month.length === 0 || day.length === 0) {
    return null;
  }

  const yearNum = Number(year);
  const monthNum = Number(month);
  const dayNum = Number(day);
  if (Number.isNaN(yearNum) || Number.isNaN(monthNum) || Number.isNaN(dayNum)) {
    return null;
  }

  const paddedYear = String(yearNum).padStart(4, '0');
  const paddedMonth = String(monthNum).padStart(2, '0');
  const paddedDay = String(dayNum).padStart(2, '0');

  return `${paddedYear}-${paddedMonth}-${paddedDay}`;
}

interface UseAgeInputProps {
  value?: string | null;
  onChange?: (value: string | null) => void;
  onBlur?: () => void;
  externalRef?: Ref<HTMLInputElement>;
  disabled?: boolean;
}

export function useAgeInput(props: UseAgeInputProps) {
  const [segments, setSegments] = useState<AgeInputSegments>(() =>
    parseIsoDateToSegments(props.value)
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const dayRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const lastEmittedRef = useRef<string | null>(props.value ?? null);

  useEffect(() => {
    const externalValue = props.value ?? null;
    if (externalValue === lastEmittedRef.current) return;
    lastEmittedRef.current = externalValue;
    setSegments(parseIsoDateToSegments(externalValue));
  }, [props.value]);

  const setDayRef = useCallback(
    (node: HTMLInputElement | null) => {
      dayRef.current = node;
      assignRef(props.externalRef, node);
    },
    [props.externalRef]
  );

  const emitChange = useCallback(
    (next: AgeInputSegments) => {
      setSegments(next);
      const iso = formatSegmentsAsIsoDate(next);
      lastEmittedRef.current = iso;
      props.onChange?.(iso);
    },
    [props.onChange]
  );

  const focusSegment = useCallback(
    (segmentKey: AgeInputSegmentKey, selectAll: boolean) => {
      const node =
        segmentKey === 'day'
          ? dayRef.current
          : segmentKey === 'month'
            ? monthRef.current
            : yearRef.current;
      if (!node) return;
      node.focus();
      if (selectAll) {
        node.select();

        return;
      }
      const length = node.value.length;
      node.setSelectionRange(length, length);
    },
    []
  );

  const handleSegmentChange = useCallback(
    (segmentKey: AgeInputSegmentKey) =>
      (event: ChangeEvent<HTMLInputElement>) => {
        const sanitized = event.target.value
          .replace(DIGITS_ONLY_REGEX, '')
          .slice(0, SEGMENT_MAX_LENGTH[segmentKey]);
        const draft = { ...segments, [segmentKey]: sanitized };
        const clampedSegmentValue = clampSegmentValue(
          segmentKey,
          sanitized,
          draft
        );
        let next: AgeInputSegments = {
          ...draft,
          [segmentKey]: clampedSegmentValue
        };
        if (segmentKey === 'month' || segmentKey === 'year') {
          next = clampDayWithMonthAndYear(next);
        }
        emitChange(next);

        if (clampedSegmentValue.length === SEGMENT_MAX_LENGTH[segmentKey]) {
          const currentIndex = SEGMENT_ORDER.indexOf(segmentKey);
          const nextSegment = SEGMENT_ORDER[currentIndex + 1];
          if (nextSegment) {
            focusSegment(nextSegment, true);
          }
        }
      },
    [emitChange, focusSegment, segments]
  );

  const handleSegmentKeyDown = useCallback(
    (segmentKey: AgeInputSegmentKey) =>
      (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Backspace' && segments[segmentKey] === '') {
          const currentIndex = SEGMENT_ORDER.indexOf(segmentKey);
          const previousSegment = SEGMENT_ORDER[currentIndex - 1];
          if (previousSegment) {
            event.preventDefault();
            focusSegment(previousSegment, false);
          }
        }
      },
    [focusSegment, segments]
  );

  const handleContainerBlur = useCallback(
    (event: FocusEvent<HTMLDivElement>) => {
      const container = containerRef.current;
      if (!container) return;
      const nextFocused = event.relatedTarget as Node | null;
      if (nextFocused && container.contains(nextFocused)) return;
      props.onBlur?.();
    },
    [props.onBlur]
  );

  const handleContainerClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (props.disabled) return;
      if (shouldSkipInputContainerFocus(event.target)) return;
      focusSegment('day', false);
    },
    [focusSegment, props.disabled]
  );

  const segmentRefs = {
    day: setDayRef,
    month: monthRef,
    year: yearRef
  } as const;

  return {
    segments,
    containerRef,
    segmentRefs,
    handleSegmentChange,
    handleSegmentKeyDown,
    handleContainerBlur,
    handleContainerClick
  };
}
