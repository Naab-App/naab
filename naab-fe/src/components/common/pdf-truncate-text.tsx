import type { ComponentProps, ReactNode } from 'react';
import { Text } from '@react-pdf/renderer';
import { truncatePdfText } from '@/utils/common/pdf';

const DEFAULT_PDF_TEXT_MAX_LENGTH = 80;

type PdfTruncateTextProps = Omit<ComponentProps<typeof Text>, 'children'> & {
  children?: ReactNode;
  maxLength?: number;
};

function truncateChildren(node: ReactNode, maxLength: number): ReactNode {
  if (typeof node === 'string' || typeof node === 'number') {
    return truncatePdfText(String(node), maxLength);
  }
  if (Array.isArray(node)) {
    return node.map((item) => truncateChildren(item, maxLength));
  }
  return node;
}

export function PdfTruncateText(props: PdfTruncateTextProps) {
  const maxLength = props.maxLength ?? DEFAULT_PDF_TEXT_MAX_LENGTH;
  const { children, maxLength: _maxLength, ...textProps } = props;

  return <Text {...textProps}>{truncateChildren(children, maxLength)}</Text>;
}
