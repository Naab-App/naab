import type * as React from 'react';
import {
  markImageSrcLoaded,
  useCachedImageSrc
} from '@/hooks/common/use-cached-image-src';

interface CachedImageProps extends Omit<
  React.ImgHTMLAttributes<HTMLImageElement>,
  'src'
> {
  src?: string | null;
  keepPreviousWhileLoading?: boolean;
}

export function CachedImage(props: CachedImageProps) {
  const { keepPreviousWhileLoading, onLoad, src, ...imageProps } = props;
  const resolvedSrc = useCachedImageSrc(src, {
    keepPreviousWhileLoading: keepPreviousWhileLoading ?? true
  });

  if (!resolvedSrc) {
    return null;
  }

  return (
    <img
      {...imageProps}
      src={resolvedSrc}
      onLoad={(event) => {
        markImageSrcLoaded(src ?? resolvedSrc);
        onLoad?.(event);
      }}
    />
  );
}
