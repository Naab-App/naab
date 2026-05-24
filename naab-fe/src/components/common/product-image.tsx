import { PackageIcon } from '@phosphor-icons/react';
import { CachedImage } from '@/components/common/cached-image';
import { cn } from '@/utils/common/cn';

const PRODUCT_IMAGE_SIZE = {
  xs: { container: 'size-6', icon: 'size-3.5' },
  sm: { container: 'size-8', icon: 'size-4' },
  md: { container: 'size-10', icon: 'size-5' },
  lg: { container: 'size-12', icon: 'size-6' }
} as const;

type ProductImageSize = keyof typeof PRODUCT_IMAGE_SIZE;

interface ProductImageProps {
  name: string;
  imageUrl?: string | null;
  className?: string;
  size?: ProductImageSize;
}

export function ProductImage(props: ProductImageProps) {
  const size = PRODUCT_IMAGE_SIZE[props.size ?? 'md'];

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-background-elevated',
        size.container,
        props.className
      )}
    >
      {props.imageUrl ? (
        <CachedImage src={props.imageUrl} className="size-full object-cover" />
      ) : (
        <PackageIcon
          className={cn('text-text-secondary', size.icon)}
          weight="duotone"
        />
      )}
    </div>
  );
}
