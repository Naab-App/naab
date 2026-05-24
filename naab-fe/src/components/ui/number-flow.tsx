import { forwardRef } from 'react';
import ExternalNumberFlow from '@number-flow/react';
import type { NumberFlowElement, NumberFlowProps } from '@number-flow/react';

export type { Format, NumberFlowElement, NumberFlowProps } from '@number-flow/react';
export { useCanAnimate } from '@number-flow/react';

const NumberFlow = forwardRef<NumberFlowElement, NumberFlowProps>((props, ref) => (
  <ExternalNumberFlow ref={ref} {...props} animated={props.animated ?? true} />
));

NumberFlow.displayName = 'NumberFlow';

export { NumberFlow };
