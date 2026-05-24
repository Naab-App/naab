import { renderLowerLeftToothSvg } from '@/utils/common/tooth-schema/lower-left';
import { renderLowerRightToothSvg } from '@/utils/common/tooth-schema/lower-right';
import type { RenderToothSvgParams } from '@/utils/common/tooth-schema/types';
import { renderUpperLeftToothSvg } from '@/utils/common/tooth-schema/upper-left';
import { renderUpperRightToothSvg } from '@/utils/common/tooth-schema/upper-right';

export function renderToothSvg(params: RenderToothSvgParams) {
  const quadrant = Math.floor(params.tooth / 10);
  const position = params.tooth % 10;

  if (position < 1) {
    return null;
  }

  switch (quadrant) {
    case 1:
      return position <= 8 ? renderUpperRightToothSvg(params) : null;
    case 2:
      return position <= 9 ? renderUpperLeftToothSvg(params) : null;
    case 3:
      return position <= 8 ? renderLowerLeftToothSvg(params) : null;
    case 4:
      return position <= 8 ? renderLowerRightToothSvg(params) : null;
    default:
      return null;
  }
}
