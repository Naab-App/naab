export const SENSITIVE_VALUE_STATIC_MASK = '●●●●●';

export const SENSITIVE_VALUE_SWAP_TRANSITION = {
  type: 'spring' as const,
  stiffness: 560,
  damping: 42,
  mass: 0.5
};

export const SENSITIVE_VALUE_VEIL_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1] as const
};

export const SENSITIVE_VALUE_VARIANTS = {
  revealed: { opacity: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)' },
  obscured: {
    opacity: 0,
    y: 10,
    scale: 0.985,
    clipPath: 'inset(0% 0% 100% 0%)'
  }
} as const;

export const SENSITIVE_VALUE_MASK_VARIANTS = {
  obscured: { opacity: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)' },
  revealed: {
    opacity: 0,
    y: -10,
    scale: 1.015,
    clipPath: 'inset(100% 0% 0% 0%)'
  }
} as const;

export const SENSITIVE_VALUE_VEIL_VARIANTS = {
  obscured: { opacity: 0.26, x: '0%', scaleX: 1 },
  revealed: { opacity: 0, x: '18%', scaleX: 0.84 }
} as const;
