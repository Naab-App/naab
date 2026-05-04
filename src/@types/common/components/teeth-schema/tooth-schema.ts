export interface ToothSchemaConfig {
  tooth: number;
  /** Permanent FDI number whose SVG path to draw when `tooth` is primary (or non-SVG) numbering. */
  renderTooth?: number;
  className?: string;
  size?: number | string;
}
