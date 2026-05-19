import type { DocumentProps } from '@react-pdf/renderer';
import { pdf } from '@react-pdf/renderer';
import type { ReactElement } from 'react';

export function renderPdfBlob(
  element: ReactElement<DocumentProps>
): Promise<Blob> {
  return pdf(element).toBlob();
}
