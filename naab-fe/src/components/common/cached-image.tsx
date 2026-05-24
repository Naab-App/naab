import type { ImgHTMLAttributes } from 'react';
import {
  markImageSrcLoaded,
  useCachedImageSrc
} from '@/hooks/common/cached-image-src';

interface CachedImageProps extends Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'src'
> {
  src?: string | null;
}

export function CachedImage(props: CachedImageProps) {
  const resolvedSrc = useCachedImageSrc(props.src);

  if (!resolvedSrc) {
    return null;
  }

  return (
    <img
      {...props}
      src={resolvedSrc}
      onLoad={(event) => {
        markImageSrcLoaded(props.src ?? resolvedSrc);
        props.onLoad?.(event);
      }}
    />
  );
}
