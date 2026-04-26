import { resolveLocale } from '@/integrations/i18n/config';
import { Text, View } from '@react-pdf/renderer';
import type { Style } from '@react-pdf/types';
import {
  applyActiveConversionToAmount,
  getCurrencyCode,
  getCurrencyLocale
} from '@/utils/common/currency';

const CURRENCY_LABELS: Record<string, Record<string, string>> = {
  ILS: { ar: 'شيكل', en: 'ILS' },
  USD: { ar: 'دولار', en: 'USD' }
};

function getCurrencyLabel(language: string): string {
  const code = getCurrencyCode();
  const labels = CURRENCY_LABELS[code];
  const base = resolveLocale(language);

  return labels?.[base] ?? code;
}

function formatCurrencyAmount(amount: number): string {
  return applyActiveConversionToAmount(amount).toLocaleString(
    getCurrencyLocale(),
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }
  );
}

function stripLayoutClutterFromTextStyle(
  style: Style | undefined
): Style | undefined {
  if (!style || typeof style !== 'object') {
    return style;
  }
  const next = { ...style } as Record<string, unknown>;
  delete next.textAlign;
  delete next.width;
  delete next.minWidth;
  delete next.flexShrink;
  delete next.flexGrow;

  return next as Style;
}

function stripTextAlignOnly(style: Style | undefined): Style | undefined {
  if (!style || typeof style !== 'object') {
    return style;
  }
  const next = { ...style } as Record<string, unknown>;
  delete next.textAlign;

  return next as Style;
}

function mapBaseStyles(
  styles: Style[],
  mapper: (s: Style) => Style | undefined
): Style[] {
  return styles
    .map((s) => mapper(s))
    .filter((s): s is Style => s !== undefined && typeof s === 'object');
}

interface InvoiceCurrencyTextProps {
  amount: number;
  language: string;
  isRtl: boolean;
  style?: Style | Style[];
  textDirection: Style;
  rtlClusterJustify?: 'start' | 'end';
}

export function InvoiceCurrencyText(props: InvoiceCurrencyTextProps) {
  const formatted = formatCurrencyAmount(props.amount);
  const label = getCurrencyLabel(props.language);
  const baseStyle =
    props.style === undefined
      ? []
      : Array.isArray(props.style)
        ? props.style
        : [props.style];
  const rootStyle =
    props.style === undefined
      ? props.textDirection
      : [...baseStyle, props.textDirection];
  const layoutOnlyStyle = mapBaseStyles(baseStyle, (s) =>
    stripTextAlignOnly(s)
  );
  const textTypography = mapBaseStyles(baseStyle, (s) =>
    stripLayoutClutterFromTextStyle(s)
  );
  const clusterJustify =
    props.rtlClusterJustify === 'start' ? 'flex-start' : 'flex-end';
  const amountRunStyle: Style = {
    direction: 'ltr',
    fontFamily: 'Tajawal'
  };
  const labelRunStyle: Style = {
    fontFamily: 'Tajawal'
  };

  if (!props.isRtl) {
    return <Text style={rootStyle}>{`${formatted} ${label}`}</Text>;
  }

  const innerRowStyle: Style = {
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'baseline',
    justifyContent: clusterJustify,
    flexWrap: 'nowrap',
    flexShrink: 0,
    flexGrow: 0
  };

  const inner = (
    <View style={innerRowStyle}>
      <Text style={[...textTypography, labelRunStyle]}>{`${label} `}</Text>
      <Text style={[...textTypography, amountRunStyle]}>{formatted}</Text>
    </View>
  );

  if (props.rtlClusterJustify === 'end') {
    return (
      <View
        style={[{ width: '100%', alignSelf: 'stretch' }, ...layoutOnlyStyle]}
      >
        {inner}
      </View>
    );
  }

  return <View style={[...layoutOnlyStyle]}>{inner}</View>;
}
