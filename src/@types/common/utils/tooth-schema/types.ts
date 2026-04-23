import type { ToothColorPalette } from '@/components/common/teeth-schema/treatment-colors';

export interface ToothSvgStyle {
  fillRule: 'evenodd';
  clipRule: 'evenodd';
  strokeLinejoin: 'round';
  strokeMiterlimit: 2;
}

export interface RenderToothSvgParams {
  tooth: number;
  size: number;
  colors: ToothColorPalette;
  svgStyle: ToothSvgStyle;
}
