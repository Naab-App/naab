import { useMemo } from 'react';
import { isLtrOnlyText } from '@/lib/text-direction';
import { useDirection } from '@/hooks/common/use-direction';

interface TruncateDirectionResult {
  dir: 'ltr' | undefined;
  className: string | undefined;
}

export function useTruncateDirection(
  text: string | null | undefined
): TruncateDirectionResult {
  const documentDir = useDirection();

  return useMemo(() => {
    if (documentDir === 'ltr' || !isLtrOnlyText(text)) {
      return { dir: undefined, className: undefined };
    }

    return { dir: 'ltr' as const, className: 'truncate-ltr' };
  }, [text, documentDir]);
}
