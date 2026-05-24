import { resolveLocale } from '@/integrations/i18n/config';
import { View } from '@react-pdf/renderer';
import type { Style } from '@react-pdf/types';
import { PdfTruncateText as Text } from '@/components/common/pdf-truncate-text';
import {
  formatCurrencyAmountOnly,
  getCurrencyCode
} from '@/utils/common/currency';

const CURRENCY_LABELS: Record<string, Record<string, string>> = {
  ILS: { ar: 'شيكل', en: 'ILS' }
};

const TEXT_LAYOUT_KEYS = [
  'textAlign',
  'width',
  'minWidth',
  'flexShrink',
  'flexGrow'
] as const;

const VIEW_LAYOUT_KEYS = ['textAlign'] as const;

const PDF_CURRENCY_FONT = 'Tajawal';

function getCurrencyLabel(language: string): string {
  const code = getCurrencyCode();
  const labels = CURRENCY_LABELS[code];
  const base = resolveLocale(language);

  return labels?.[base] ?? code;
}

function omitStyleKeys(
  style: Style | undefined,
  keys: readonly (keyof Style)[]
): Style | undefined {
  if (!style || typeof style !== 'object') {
    return style;
  }
  const next = { ...style } as Record<string, unknown>;
  for (const key of keys) {
    delete next[key];
  }

  return next as Style;
}

function mapStyles(
  styles: Style[],
  keys: readonly (keyof Style)[]
): Style[] {
  return styles
    .map((style) => omitStyleKeys(style, keys))
    .filter(
      (style): style is Style =>
        style !== undefined && typeof style === 'object'
    );
}

function normalizeStyles(style: Style | Style[] | undefined): Style[] {
  if (style === undefined) {
    return [];
  }

  return Array.isArray(style) ? style : [style];
}

interface InvoiceCurrencyTextProps {
  amount: number;
  language: string;
  isRtl: boolean;
  style?: Style | Style[];
  textDirection: Style;
}

export function InvoiceCurrencyText(props: InvoiceCurrencyTextProps) {
  const formatted = formatCurrencyAmountOnly(props.amount);
  const label = getCurrencyLabel(props.language);
  const baseStyle = normalizeStyles(props.style);
  const rootStyle =
    props.style === undefined
      ? props.textDirection
      : [...baseStyle, props.textDirection];
  const viewLayoutStyle = mapStyles(baseStyle, VIEW_LAYOUT_KEYS);
  const textTypography = mapStyles(baseStyle, TEXT_LAYOUT_KEYS);
  const amountRunStyle: Style = {
    direction: 'ltr',
    fontFamily: PDF_CURRENCY_FONT
  };
  const labelRunStyle: Style = {
    fontFamily: PDF_CURRENCY_FONT
  };

  if (!props.isRtl) {
    return <Text style={rootStyle}>{`${formatted} ${label}`}</Text>;
  }

  return (
    <View style={viewLayoutStyle}>
      <View
        style={{
          flexDirection: 'row',
          direction: 'ltr',
          alignItems: 'baseline',
          justifyContent: 'flex-start',
          flexWrap: 'nowrap',
          flexShrink: 0,
          flexGrow: 0
        }}
      >
        <Text style={[...textTypography, labelRunStyle]}>{`${label} `}</Text>
        <Text style={[...textTypography, amountRunStyle]}>{formatted}</Text>
      </View>
    </View>
  );
}
