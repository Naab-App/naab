export interface OrbConfig {
  anchor: { cx: number; cy: number };
  gradientCenter: { gx: number; gy: number };
  depth: number;
  size: string;
  colors: [string, string];
  blur: number;
  drift: { x: number[]; y: number[] };
  driftDuration: number;
  rotate: number[];
  rotateDuration: number;
  scalePulse: number[];
  scaleDuration: number;
}
