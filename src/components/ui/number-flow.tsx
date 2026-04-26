import { forwardRef } from 'react';
import ExternalNumberFlow, {
  NumberFlowGroup,
  useCanAnimate as useExternalCanAnimate,
  useIsSupported
} from '@number-flow/react';
import type { NumberFlowElement, NumberFlowProps } from '@number-flow/react';
import { useReducedMotionPreference } from '@/hooks/common/reduced-motion';

export type {
  Format,
  NumberFlowElement,
  NumberFlowProps,
  Value
} from '@number-flow/react';
export { NumberFlowGroup, useIsSupported };

export const NumberFlow = forwardRef<NumberFlowElement, NumberFlowProps>(
  function NumberFlow(props, ref) {
    const { animated = true, ...rest } = props;
    const reducedMotionPreference = useReducedMotionPreference();

    return (
      <ExternalNumberFlow
        ref={ref}
        animated={animated && !reducedMotionPreference}
        {...rest}
      />
    );
  }
);

NumberFlow.displayName = 'NumberFlow';

export function useCanAnimate(
  options?: Parameters<typeof useExternalCanAnimate>[0]
): boolean {
  const canAnimate = useExternalCanAnimate(options);
  const reducedMotionPreference = useReducedMotionPreference();

  return canAnimate && !reducedMotionPreference;
}
