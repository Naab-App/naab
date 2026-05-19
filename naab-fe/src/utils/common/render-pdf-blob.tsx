import type { ReactElement } from 'react';
import type { DocumentProps } from '@react-pdf/renderer';
import { pdf } from '@react-pdf/renderer';

export function renderPdfBlob(
  element: ReactElement<DocumentProps>
): Promise<Blob> {
  return pdf(element).toBlob();
}
