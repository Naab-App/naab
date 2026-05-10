import { renderLowerLeftToothSvg } from '@/utils/common/tooth-schema/lower-left';
import { renderLowerRightToothSvg } from '@/utils/common/tooth-schema/lower-right';
import type { RenderToothSvgParams } from '@/utils/common/tooth-schema/types';
import { renderUpperLeftToothSvg } from '@/utils/common/tooth-schema/upper-left';
import { renderUpperRightToothSvg } from '@/utils/common/tooth-schema/upper-right';

export function renderToothSvg(params: RenderToothSvgParams) {
  if (params.tooth >= 11 && params.tooth <= 18) {
    return renderUpperRightToothSvg(params);
  }

  if (params.tooth >= 21 && params.tooth <= 29) {
    return renderUpperLeftToothSvg(params);
  }

  if (params.tooth >= 31 && params.tooth <= 38) {
    return renderLowerLeftToothSvg(params);
  }

  if (params.tooth >= 41 && params.tooth <= 48) {
    return renderLowerRightToothSvg(params);
  }

  return null;
}
