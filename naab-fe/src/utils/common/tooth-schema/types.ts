import type { ToothColorPalette } from '@/components/common/teeth-schema';

export interface ToothSvgStyle {
  fillRule: 'evenodd';
  clipRule: 'evenodd';
  strokeLinejoin: 'round';
  strokeMiterlimit: 2;
}

export interface RenderToothSvgParams {
  tooth: number;
  size: number | string;
  colors: ToothColorPalette;
  svgStyle: ToothSvgStyle;
}
