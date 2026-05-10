export function createStepsDialogSlideVariants(isRtl: boolean) {
  return {
    enter: (direction: number) => ({
      x: isRtl
        ? direction > 0
          ? '-100%'
          : '100%'
        : direction > 0
          ? '100%'
          : '-100%',
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => ({
      x: isRtl
        ? direction > 0
          ? '100%'
          : '-100%'
        : direction > 0
          ? '-100%'
          : '100%',
      opacity: 0
    })
  };
}
