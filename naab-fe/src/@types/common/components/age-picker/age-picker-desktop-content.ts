export type ActiveSegment = 'year' | 'monthDay';

export interface PickerPosition {
  top?: number;
  bottom?: number;
  left: number;
  transformX: 'center' | 'left' | 'right';
}
