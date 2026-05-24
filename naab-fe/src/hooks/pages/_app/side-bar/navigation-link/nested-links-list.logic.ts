export const NESTED_LINK_PRELOAD_DELAY_MS = 80;

interface NestedLinksListTransitionOptions {
  shouldAnimate: boolean;
}

const ROW_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
const ROW_MS = 400;
const EDGE_MS = 300;
const LABEL_TRANSITION_CLASS_NAME =
  'transition-[opacity,width,margin] duration-300';
const GUTTER_TRANSITION = [
  `margin-inline-start ${EDGE_MS}ms ${ROW_EASE}`,
  `margin-top ${EDGE_MS}ms ${ROW_EASE}`
].join(', ');
const CONTENT_PAD_TRANSITION = `padding-inline-start ${EDGE_MS}ms ${ROW_EASE}`;

export function resolveNestedLinksListTransitions(
  options: NestedLinksListTransitionOptions
) {
  const isInstant = !options.shouldAnimate;

  return {
    isInstant,
    rowTransition: isInstant
      ? 'none'
      : `grid-template-rows ${ROW_MS}ms ${ROW_EASE}`,
    gutterTransition: GUTTER_TRANSITION,
    contentPadTransition: CONTENT_PAD_TRANSITION,
    lineOpacityTransition: isInstant
      ? 'none'
      : `opacity ${EDGE_MS}ms ${ROW_EASE}`,
    labelTransitionClassName: LABEL_TRANSITION_CLASS_NAME
  };
}
