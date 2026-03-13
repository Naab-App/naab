import type * as React from 'react';
import { useCachedImageSrc } from '@/hooks/common/use-cached-image-src';

interface CachedImageProps extends Omit<
  React.ImgHTMLAttributes<HTMLImageElement>,
  'src'
> {
  src?: string | null;
  keepPreviousWhileLoading?: boolean;
}

export function CachedImage(props: CachedImageProps) {
  const { keepPreviousWhileLoading, src, ...imageProps } = props;
  const resolvedSrc = useCachedImageSrc(src, {
    keepPreviousWhileLoading: keepPreviousWhileLoading ?? true
  });

  if (!resolvedSrc) {
    return null;
  }

  return <img {...imageProps} src={resolvedSrc} />;
}
