import type { ReactNode } from 'react';
import { Text } from '@react-pdf/renderer';
import type { HyphenationCallback, Style } from '@react-pdf/types';
import { truncatePdfText } from '@/utils/common/pdf';

const DEFAULT_PDF_TEXT_MAX_LENGTH = 80;

interface PdfTextProps {
  break?: boolean;
  debug?: boolean;
  fixed?: boolean;
  hyphenationCallback?: HyphenationCallback;
  id?: string;
  minPresenceAhead?: number;
  orphans?: number;
  render?: (props: {
    pageNumber: number;
    subPageNumber: number;
    subPageTotalPages: number;
    totalPages: number;
  }) => ReactNode;
  style?: Style | Style[];
  widows?: number;
  wrap?: boolean;
}

interface PdfTruncateTextProps extends Omit<PdfTextProps, 'children'> {
  children?: ReactNode;
  maxLength?: number;
}

function truncatePdfChild(child: ReactNode, maxLength: number): ReactNode {
  if (typeof child === 'string' || typeof child === 'number') {
    return truncatePdfText(String(child), maxLength);
  }

  return child;
}

function truncatePdfChildren(
  children: ReactNode,
  maxLength: number
): ReactNode {
  return Array.isArray(children)
    ? children.map((child) => truncatePdfChild(child, maxLength))
    : truncatePdfChild(children, maxLength);
}

export function PdfTruncateText(props: PdfTruncateTextProps) {
  const {
    children,
    maxLength = DEFAULT_PDF_TEXT_MAX_LENGTH,
    ...textProps
  } = props;

  return <Text {...textProps}>{truncatePdfChildren(children, maxLength)}</Text>;
}
