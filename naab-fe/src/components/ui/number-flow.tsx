import { forwardRef } from 'react';
import ExternalNumberFlow, {
  useCanAnimate as useExternalCanAnimate
} from '@number-flow/react';
import type { NumberFlowElement, NumberFlowProps } from '@number-flow/react';

export type {
  Format,
  NumberFlowElement,
  NumberFlowProps
} from '@number-flow/react';

const NumberFlow = forwardRef<NumberFlowElement, NumberFlowProps>(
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

export { NumberFlow };
