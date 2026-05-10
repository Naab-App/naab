import { forwardRef } from 'react';
import ExternalNumberFlow, {
  NumberFlowGroup,
  useCanAnimate as useExternalCanAnimate,
  useIsSupported
} from '@number-flow/react';
import type { NumberFlowElement, NumberFlowProps } from '@number-flow/react';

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

    return <ExternalNumberFlow ref={ref} animated={animated} {...rest} />;
  }
);

NumberFlow.displayName = 'NumberFlow';

export function useCanAnimate(
  options?: Parameters<typeof useExternalCanAnimate>[0]
): boolean {
  return useExternalCanAnimate(options);
}
