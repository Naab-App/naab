export const SENSITIVE_SECTION_OVERLAY_VARIANTS = {
  hidden: { opacity: 0, backdropFilter: 'blur(0px)' },
  visible: { opacity: 1, backdropFilter: 'blur(12px)' }
} as const;

export const SENSITIVE_SECTION_ICON_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 }
} as const;

export const SENSITIVE_SECTION_SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 30,
  mass: 0.8
};
