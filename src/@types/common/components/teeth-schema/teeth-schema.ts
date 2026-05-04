export interface ToothConfig {
  tooth: number;
  /** When set, `ToothSchema` renders the permanent tooth SVG for this number; interaction uses `tooth`. */
  renderTooth?: number;
  x: number;
  y: number;
  size: number;
  labelX: number;
  labelY: number;
}
