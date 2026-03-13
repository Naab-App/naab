import { PackageIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { CachedImage } from '@/components/common/cached-image';
import { cn } from '@/utils/common/cn';

const productImageVariants = cva(
  'relative flex shrink-0 bg-background-elevated items-center justify-center overflow-hidden rounded-lg',
  {
    variants: {
      size: {
        xs: 'size-6',
        sm: 'size-8',
        md: 'size-10',
        lg: 'size-12'
      }
    },
    defaultVariants: {
      size: 'md'
    }
  }
);

const iconSizeVariants = cva('', {
  variants: {
    size: {
      xs: 'size-3.5',
      sm: 'size-4',
      md: 'size-5',
      lg: 'size-6'
    }
  },
  defaultVariants: {
    size: 'md'
  }
});

interface ProductImageProps extends VariantProps<typeof productImageVariants> {
  name: string;
  imageUrl?: string | null;
  className?: string;
}

export function ProductImage(props: ProductImageProps) {
  return (
    <div
      className={cn(
        productImageVariants({ size: props.size }),
        props.className
      )}
    >
      {props.imageUrl ? (
        <CachedImage
          src={props.imageUrl}
          alt={props.name}
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        <PackageIcon
          className={cn(
            iconSizeVariants({ size: props.size }),
            'text-text-secondary'
          )}
          weight="duotone"
        />
      )}
    </div>
  );
}
