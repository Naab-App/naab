import type {
  RenderToothSvgParams,
  ToothSvgStyle
} from '@/utils/common/tooth-schema/types';

type ToothSvgFill = 'accent' | 'fill';

export interface ToothSvgSpec {
  viewBox: string;
  paths: readonly (readonly [d: string, fill: ToothSvgFill])[];
  style?: ToothSvgStyle;
}

export const EVENODD_TOOTH_SVG_STYLE = {
  fillRule: 'evenodd',
  clipRule: 'evenodd',
  strokeLinejoin: 'round',
  strokeMiterlimit: 2
} as const satisfies ToothSvgStyle;

export function renderToothSvgSpec(
  params: RenderToothSvgParams,
  spec: ToothSvgSpec | undefined
) {
  if (!spec) return null;

  const { size, colors, svgStyle } = params;

  return (
    <svg
      width={size}
      height={size}
      viewBox={spec.viewBox}
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      style={spec.style ?? svgStyle}
    >
      <g>
        {spec.paths.map(([d, fill], index) => (
          <path
            key={index}
            d={d}
            className="transition-colors duration-200"
            style={{ fill: colors[fill] }}
          />
        ))}
      </g>
    </svg>
  );
}
