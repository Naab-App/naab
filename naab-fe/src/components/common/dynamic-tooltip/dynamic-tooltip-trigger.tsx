'use client';

import {
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
  type Ref,
  cloneElement,
  isValidElement,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import type { DynamicTooltipTriggerProps } from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';
import {
  composeFocusHandlers,
  composePointerHandlers
} from '@/components/common/dynamic-tooltip/compose-trigger-handlers';
import { useDynamicTooltipContext } from '@/components/common/dynamic-tooltip/dynamic-tooltip-context';
import type { MeasuredLabelSize } from '@/components/common/dynamic-tooltip/dynamic-tooltip-internal-types';
import { DynamicTooltipMeasureSpan } from '@/components/common/dynamic-tooltip/dynamic-tooltip-measure-span';
import { assignRef } from '@/utils/common/assign-ref';
import { cn } from '@/utils/common/cn';

function getElementProps(
  element: ReactElement
): React.ComponentPropsWithoutRef<'button'> & {
  ref?: Ref<HTMLElement>;
} {
  return element.props as React.ComponentPropsWithoutRef<'button'> & {
    ref?: Ref<HTMLElement>;
  };
}

export function DynamicTooltipTrigger(props: DynamicTooltipTriggerProps) {
  const dynamicTooltipContext = useDynamicTooltipContext();
  const {
    activateTrigger,
    activeTriggerId,
    containsInteractiveTarget,
    getTriggerIdForTarget,
    registerTrigger,
    resetOpenDelayOnTriggerChange,
    scheduleClose,
    unregisterTrigger
  } = dynamicTooltipContext;
  const generatedTriggerId = useId().replace(/:/g, '');
  const triggerId = props.id ?? generatedTriggerId;
  const triggerElementRef = useRef<HTMLElement | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const widthMeasureRef = useRef<HTMLSpanElement | null>(null);
  const [measuredSize, setMeasuredSize] = useState<MeasuredLabelSize>({
    width: undefined,
    height: undefined
  });
  const openDelay = props.openDelay ?? dynamicTooltipContext.openDelay;

  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current != null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  const labelRef = useRef(props.label);
  const sizeRef = useRef(measuredSize);
  const disabledRef = useRef(props.disabled);
  const renderElementRefRef = useRef<Ref<HTMLElement> | undefined>(undefined);

  labelRef.current = props.label;
  sizeRef.current = measuredSize;
  disabledRef.current = props.disabled;
  renderElementRefRef.current =
    props.render && isValidElement(props.render)
      ? getElementProps(props.render).ref
      : undefined;

  const setTriggerRef = useCallback(
    (element: HTMLElement | null) => {
      const previousElement = triggerElementRef.current;
      triggerElementRef.current = element;

      if (element) {
        registerTrigger(triggerId, {
          element,
          label: labelRef.current,
          width: sizeRef.current.width,
          height: sizeRef.current.height,
          disabled: disabledRef.current
        });
      } else {
        unregisterTrigger(triggerId, previousElement);
      }

      assignRef(renderElementRefRef.current, element);
    },
    [registerTrigger, triggerId, unregisterTrigger]
  );

  useLayoutEffect(() => {
    const element = triggerElementRef.current;

    if (!element) {
      return;
    }

    registerTrigger(triggerId, {
      element,
      label: props.label,
      width: measuredSize.width,
      height: measuredSize.height,
      disabled: props.disabled
    });
  }, [
    measuredSize.height,
    measuredSize.width,
    props.disabled,
    props.label,
    registerTrigger,
    triggerId
  ]);

  useLayoutEffect(() => {
    return () => {
      clearOpenTimer();
    };
  }, [clearOpenTimer]);

  useLayoutEffect(() => {
    if (props.disabled) {
      clearOpenTimer();

      return;
    }

    const element = widthMeasureRef.current;

    if (!element) {
      return;
    }

    const measure = () => {
      const rect = element.getBoundingClientRect();
      const nextSize = {
        width: Math.ceil(rect.width),
        height: Math.ceil(rect.height)
      };

      setMeasuredSize((currentSize) =>
        currentSize.width === nextSize.width &&
        currentSize.height === nextSize.height
          ? currentSize
          : nextSize
      );
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [clearOpenTimer, props.disabled, props.label]);

  const activateTriggerWithDelay = useCallback(() => {
    clearOpenTimer();

    const isActiveTrigger = activeTriggerId === triggerId;
    const shouldResetOpenDelay =
      resetOpenDelayOnTriggerChange &&
      dynamicTooltipContext.isOpen &&
      !isActiveTrigger;

    if (
      openDelay <= 0 ||
      (dynamicTooltipContext.isOpen && !shouldResetOpenDelay)
    ) {
      activateTrigger(triggerId);

      return;
    }

    if (shouldResetOpenDelay) {
      scheduleClose();
    }

    openTimerRef.current = setTimeout(() => {
      openTimerRef.current = null;
      activateTrigger(triggerId);
    }, openDelay);
  }, [
    activateTrigger,
    activeTriggerId,
    clearOpenTimer,
    dynamicTooltipContext.isOpen,
    openDelay,
    resetOpenDelayOnTriggerChange,
    scheduleClose,
    triggerId
  ]);

  const handlePointerEnter = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!props.disabled && event.pointerType !== 'touch') {
        activateTriggerWithDelay();
      }
    },
    [activateTriggerWithDelay, props.disabled]
  );

  const handlePointerLeave = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      clearOpenTimer();

      const relatedTriggerId = getTriggerIdForTarget(event.relatedTarget);

      if (
        resetOpenDelayOnTriggerChange &&
        relatedTriggerId != null &&
        relatedTriggerId !== triggerId
      ) {
        scheduleClose();

        return;
      }

      if (!containsInteractiveTarget(event.relatedTarget)) {
        scheduleClose();
      }
    },
    [
      clearOpenTimer,
      containsInteractiveTarget,
      getTriggerIdForTarget,
      resetOpenDelayOnTriggerChange,
      scheduleClose,
      triggerId
    ]
  );

  const handleFocus = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      if (props.disabled) {
        return;
      }

      clearOpenTimer();

      if (!event.currentTarget.matches(':focus-visible')) {
        return;
      }

      activateTriggerWithDelay();
    },
    [activateTriggerWithDelay, clearOpenTimer, props.disabled]
  );

  const handleBlur = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      clearOpenTimer();
      if (!containsInteractiveTarget(event.relatedTarget)) {
        scheduleClose();
      }
    },
    [clearOpenTimer, containsInteractiveTarget, scheduleClose]
  );

  const state = activeTriggerId === triggerId ? 'open' : 'closed';
  const sharedTriggerProps = {
    ref: setTriggerRef,
    id: triggerId,
    className: props.className,
    'data-slot': 'dynamic-tooltip-trigger',
    'data-state': state,
    onFocus: composeFocusHandlers(handleFocus, props.onFocus),
    onBlur: composeFocusHandlers(handleBlur, props.onBlur),
    onPointerEnter: composePointerHandlers(
      handlePointerEnter,
      props.onPointerEnter
    ),
    onPointerLeave: composePointerHandlers(
      handlePointerLeave,
      props.onPointerLeave
    )
  };
  const {
    label: _label,
    render: _render,
    openDelay: _openDelay,
    disabled: _disabled,
    children,
    ...buttonProps
  } = props;
  const measureSpan = (
    <DynamicTooltipMeasureSpan
      hidden={Boolean(props.disabled)}
      label={props.label}
      measureRef={widthMeasureRef}
    />
  );

  if (props.render && isValidElement(props.render)) {
    const elementProps = getElementProps(props.render);
    const renderedElement = props.render as ReactElement;

    return (
      <>
        {measureSpan}
        {cloneElement(renderedElement, {
          ...buttonProps,
          ...sharedTriggerProps,
          className: cn(elementProps.className, props.className),
          onFocus: composeFocusHandlers(
            handleFocus,
            elementProps.onFocus,
            props.onFocus
          ),
          onBlur: composeFocusHandlers(handleBlur, elementProps.onBlur, props.onBlur),
          onPointerEnter: composePointerHandlers(
            handlePointerEnter,
            elementProps.onPointerEnter,
            props.onPointerEnter
          ),
          onPointerLeave: composePointerHandlers(
            handlePointerLeave,
            elementProps.onPointerLeave,
            props.onPointerLeave
          )
        } as React.ComponentPropsWithoutRef<'button'>)}
      </>
    );
  }

  return (
    <>
      {measureSpan}
      <button disabled={props.disabled} {...buttonProps} {...sharedTriggerProps}>
        {children}
      </button>
    </>
  );
}
