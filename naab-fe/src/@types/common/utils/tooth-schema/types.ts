import type { ToothColorPalette } from '@/@types/common/components/teeth-schema/treatment-colors';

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
