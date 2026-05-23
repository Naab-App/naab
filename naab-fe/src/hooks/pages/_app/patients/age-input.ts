import {
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import {
  AGE_INPUT_SEGMENT_MAX_LENGTH,
  AGE_INPUT_SEGMENT_ORDER,
  type AgeInputSegmentKey,
  type AgeInputSegments,
  clampAgeInputDayWithMonthAndYear,
  clampAgeInputSegmentValue,
  formatAgeInputSegmentsAsIsoDate,
  parseIsoDateToAgeInputSegments,
  sanitizeAgeInputSegmentValue
} from '@/utils/pages/_app/patients/age-input-segments';
import { assignRef } from '@/utils/common/assign-ref';

interface UseAgeInputProps {
  value?: string | null;
  onChange?: (value: string | null) => void;
  onBlur?: () => void;
  externalRef?: Ref<HTMLInputElement>;
}

export function useAgeInput(props: UseAgeInputProps) {
  const [segments, setSegments] = useState<AgeInputSegments>(() =>
    parseIsoDateToAgeInputSegments(props.value)
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const dayRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const lastEmittedRef = useRef<string | null>(props.value ?? null);

  const segmentRefs: Record<
    AgeInputSegmentKey,
    RefObject<HTMLInputElement | null>
  > = {
    day: dayRef,
    month: monthRef,
    year: yearRef
  };

  useEffect(() => {
    const externalValue = props.value ?? null;
    if (externalValue === lastEmittedRef.current) {
      return;
    }

    lastEmittedRef.current = externalValue;
    setSegments(parseIsoDateToAgeInputSegments(externalValue));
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
      const iso = formatAgeInputSegmentsAsIsoDate(next);
      lastEmittedRef.current = iso;
      props.onChange?.(iso);
    },
    [props.onChange]
  );

  const focusSegment = useCallback(
    (segmentKey: AgeInputSegmentKey, selectAll: boolean) => {
      const node = segmentRefs[segmentKey].current;
      if (!node) {
        return;
      }

      node.focus();
      if (selectAll) {
        node.select();

        return;
      }

      const length = node.value.length;
      node.setSelectionRange(length, length);
    },
    [segmentRefs]
  );

  const handleSegmentChange = useCallback(
    (segmentKey: AgeInputSegmentKey) =>
      (event: ChangeEvent<HTMLInputElement>) => {
        const sanitized = sanitizeAgeInputSegmentValue(
          segmentKey,
          event.target.value
        );
        const draft = { ...segments, [segmentKey]: sanitized };
        const clampedSegmentValue = clampAgeInputSegmentValue(
          segmentKey,
          sanitized,
          draft
        );
        let next: AgeInputSegments = {
          ...draft,
          [segmentKey]: clampedSegmentValue
        };
        if (segmentKey === 'month' || segmentKey === 'year') {
          next = clampAgeInputDayWithMonthAndYear(next);
        }
        emitChange(next);

        if (
          clampedSegmentValue.length === AGE_INPUT_SEGMENT_MAX_LENGTH[segmentKey]
        ) {
          const currentIndex = AGE_INPUT_SEGMENT_ORDER.indexOf(segmentKey);
          const nextSegment = AGE_INPUT_SEGMENT_ORDER[currentIndex + 1];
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
          const currentIndex = AGE_INPUT_SEGMENT_ORDER.indexOf(segmentKey);
          const previousSegment = AGE_INPUT_SEGMENT_ORDER[currentIndex - 1];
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
      if (!container) {
        return;
      }

      const nextFocused = event.relatedTarget as Node | null;
      if (nextFocused && container.contains(nextFocused)) {
        return;
      }

      props.onBlur?.();
    },
    [props.onBlur]
  );

  const focusFirstSegment = useCallback(() => {
    focusSegment('day', false);
  }, [focusSegment]);

  return {
    segments,
    containerRef,
    monthRef,
    yearRef,
    setDayRef,
    handleSegmentChange,
    handleSegmentKeyDown,
    handleContainerBlur,
    focusFirstSegment
  };
}
