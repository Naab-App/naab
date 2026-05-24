import type { OrbConfig } from '@/@types/pages/_app/patient-detail/tab-patient-information/global-drop-overlay';

function createAuroraOrbs(palette: {
  P: string;
  PL: string;
  PD: string;
}): OrbConfig[] {
  const { P, PL, PD } = palette;

  return [
    {
      anchor: { cx: 0.3, cy: 0.25 },
      gradientCenter: { gx: 45, gy: 40 },
      depth: 0.3,
      size: '85vmax',
      colors: [`${P} 18%`, `${PD} 5%`],
      blur: 90,
      drift: { x: [0, 40, -25, 30, 0], y: [0, 30, -20, 25, 0] },
      driftDuration: 28,
      rotate: [0, 3, -2, 4, 0],
      rotateDuration: 36,
      scalePulse: [1, 1.04, 0.97, 1.02, 1],
      scaleDuration: 30
    },
    {
      anchor: { cx: 0.7, cy: 0.75 },
      gradientCenter: { gx: 55, gy: 60 },
      depth: 0.35,
      size: '75vmax',
      colors: [`${PD} 15%`, `${P} 6%`],
      blur: 80,
      drift: { x: [0, -35, 20, -28, 0], y: [0, -25, 35, -15, 0] },
      driftDuration: 25,
      rotate: [0, -4, 2, -3, 0],
      rotateDuration: 32,
      scalePulse: [1, 1.03, 0.96, 1.05, 1],
      scaleDuration: 26
    },
    {
      anchor: { cx: 0.12, cy: 0.12 },
      gradientCenter: { gx: 40, gy: 40 },
      depth: 0.9,
      size: '48vmax',
      colors: [`${P} 38%`, `${PD} 14%`],
      blur: 40,
      drift: { x: [0, 80, -40, 60, 0], y: [0, 60, -30, 40, 0] },
      driftDuration: 14,
      rotate: [0, 8, -4, 6, 0],
      rotateDuration: 22,
      scalePulse: [1, 1.06, 0.97, 1.03, 1],
      scaleDuration: 18
    },
    {
      anchor: { cx: 0.88, cy: 0.85 },
      gradientCenter: { gx: 60, gy: 60 },
      depth: 1.0,
      size: '52vmax',
      colors: [`${PD} 32%`, `${P} 12%`],
      blur: 48,
      drift: { x: [0, -70, 50, -30, 0], y: [0, -50, 30, -60, 0] },
      driftDuration: 16,
      rotate: [0, -6, 3, -8, 0],
      rotateDuration: 26,
      scalePulse: [1, 1.04, 0.95, 1.07, 1],
      scaleDuration: 20
    },
    {
      anchor: { cx: 0.78, cy: 0.18 },
      gradientCenter: { gx: 50, gy: 30 },
      depth: 0.6,
      size: '34vmax',
      colors: [`${PL} 28%`, `${P} 10%`],
      blur: 35,
      drift: { x: [0, -60, 40, -20, 0], y: [0, 40, -50, 20, 0] },
      driftDuration: 12,
      rotate: [0, 12, -6, 10, 0],
      rotateDuration: 18,
      scalePulse: [1, 1.08, 0.94, 1.05, 1],
      scaleDuration: 14
    },
    {
      anchor: { cx: 0.22, cy: 0.78 },
      gradientCenter: { gx: 30, gy: 70 },
      depth: 0.75,
      size: '38vmax',
      colors: [`${P} 24%`, `${PL} 8%`],
      blur: 44,
      drift: { x: [0, 50, -30, 40, 0], y: [0, -40, 60, -20, 0] },
      driftDuration: 18,
      rotate: [0, -10, 5, -7, 0],
      rotateDuration: 24,
      scalePulse: [1, 1.05, 0.96, 1.04, 1],
      scaleDuration: 16
    },
    {
      anchor: { cx: 0.5, cy: 0.48 },
      gradientCenter: { gx: 50, gy: 50 },
      depth: 0.5,
      size: '28vmax',
      colors: [`${PL} 20%`, `${PD} 8%`],
      blur: 55,
      drift: { x: [0, 30, -50, 20, 0], y: [0, -30, 20, -40, 0] },
      driftDuration: 20,
      rotate: [0, 5, -3, 7, 0],
      rotateDuration: 28,
      scalePulse: [1, 1.03, 0.98, 1.06, 1],
      scaleDuration: 22
    },
    {
      anchor: { cx: 0.62, cy: 0.14 },
      gradientCenter: { gx: 55, gy: 35 },
      depth: 0.4,
      size: '30vmax',
      colors: [`${PL} 28%`, `${P} 8%`],
      blur: 45,
      drift: { x: [0, -45, 30, -38, 0], y: [0, 35, -48, 18, 0] },
      driftDuration: 13,
      rotate: [0, 14, -7, 10, 0],
      rotateDuration: 17,
      scalePulse: [1, 1.08, 0.93, 1.05, 1],
      scaleDuration: 13
    },
    {
      anchor: { cx: 0.35, cy: 0.88 },
      gradientCenter: { gx: 45, gy: 65 },
      depth: 0.85,
      size: '32vmax',
      colors: [`${PD} 25%`, `${PL} 8%`],
      blur: 48,
      drift: { x: [0, 48, -55, 32, 0], y: [0, -38, 28, -52, 0] },
      driftDuration: 15,
      rotate: [0, -12, 6, -9, 0],
      rotateDuration: 19,
      scalePulse: [1, 1.07, 0.94, 1.04, 1],
      scaleDuration: 14
    },
    {
      anchor: { cx: 0.92, cy: 0.45 },
      gradientCenter: { gx: 60, gy: 50 },
      depth: 0.55,
      size: '26vmax',
      colors: [`${P} 22%`, `${PL} 6%`],
      blur: 42,
      drift: { x: [0, -35, 22, -28, 0], y: [0, 28, -38, 16, 0] },
      driftDuration: 14,
      rotate: [0, 10, -6, 8, 0],
      rotateDuration: 20,
      scalePulse: [1, 1.06, 0.95, 1.04, 1],
      scaleDuration: 15
    }
  ];
}

export const GLOBAL_DROP_OVERLAY_PRIMARY_ORBS = createAuroraOrbs({
  P: 'var(--primary)',
  PL: 'color-mix(in srgb, var(--primary) 55%, white)',
  PD: 'color-mix(in srgb, var(--primary) 75%, black)'
});

export const GLOBAL_DROP_OVERLAY_DANGER_ORBS = createAuroraOrbs({
  P: 'var(--error)',
  PL: 'color-mix(in srgb, var(--error) 55%, white)',
  PD: 'color-mix(in srgb, var(--error) 75%, black)'
});

export const GLOBAL_DROP_OVERLAY_MOUSE_PULL = 30;
export const GLOBAL_DROP_OVERLAY_GRADIENT_SHIFT = 8;

export function buildGlobalDropOverlayOrbGradient(
  orb: OrbConfig,
  mx: number,
  my: number
): string {
  const dx = mx - orb.anchor.cx;
  const dy = my - orb.anchor.cy;
  const gx =
    orb.gradientCenter.gx + dx * GLOBAL_DROP_OVERLAY_GRADIENT_SHIFT;
  const gy =
    orb.gradientCenter.gy + dy * GLOBAL_DROP_OVERLAY_GRADIENT_SHIFT;

  return `radial-gradient(circle at ${gx}% ${gy}%, color-mix(in srgb, ${orb.colors[0]}, transparent) 0%, color-mix(in srgb, ${orb.colors[1]}, transparent) 45%, transparent 70%)`;
}

export function getGlobalDropOverlayOrbKey(orb: OrbConfig): string {
  return `${orb.anchor.cx}-${orb.anchor.cy}-${orb.size}`;
}
