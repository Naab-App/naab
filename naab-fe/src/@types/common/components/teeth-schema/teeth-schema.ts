export interface ToothConfig {
  tooth: number;
  renderTooth?: number;
  x: number;
  y: number;
  size: number;
  labelX: number;
  labelY: number;
}

export interface ToothColorPreviewSource {
  subscribe: (listener: () => void) => () => void;
  getToothPreviewColor: (toothNumber: number) => string | null;
}
