import type {
  RenderToothSvgParams,
  ToothSvgStyle
} from '@/utils/common/tooth-schema/types';

export interface ToothSvgSpec {
  viewBox: string;
  paths: readonly (readonly [d: string, fill: 'accent' | 'fill'])[];
  style?: ToothSvgStyle;
}

export function renderToothSvgSpec(
  params: RenderToothSvgParams,
  spec: ToothSvgSpec | undefined
) {
  if (!spec) return null;

  return (
    <svg
      width={params.size}
      height={params.size}
      viewBox={spec.viewBox}
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      style={spec.style ?? params.svgStyle}
    >
      {spec.paths.map(([d, fill]) => (
        <path key={d} d={d} fill={params.colors[fill]} />
      ))}
    </svg>
  );
}
