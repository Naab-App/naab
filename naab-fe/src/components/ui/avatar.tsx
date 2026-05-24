import type { ComponentProps, CSSProperties } from 'react';
import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { Avatar as AvatarPrimitive } from 'radix-ui';
import { Skeleton } from '@/components/ui/skeleton';
import {
  isImageSrcCached,
  markImageSrcLoaded,
  useCachedImageSrc
} from '@/hooks/common/cached-image-src';
import { getContrastForeground } from '@/utils/common/apply-preferences';
import { cn } from '@/utils/common/cn';

/** `!text-*` so menu/popover `[&_span]:text-inherit` cannot override fallback color. */
const AVATAR_COLOR = 'bg-primary !text-primary-foreground';
const AVATAR_COLOR_SOFT = 'bg-primary/10 !text-primary ring-1 ring-primary/20';
const AVATAR_IMAGE_FALLBACK_DELAY_MS = 200;

export function getInitialsFromName(name: string): string {
  const trimmed = name.trim();

  return trimmed ? trimmed[0].toUpperCase() : '?';
}

const avatarVariants = cva(
  'relative flex shrink-0 overflow-hidden rounded-full',
  {
    variants: {
      size: {
        xs: 'size-6',
        sm: 'size-8',
        md: 'size-10',
        lg: 'size-12',
        xl: 'size-14',
        '2xl': 'size-16',
        '3xl': 'size-18',
        '4xl': 'size-20'
      }
    },
    defaultVariants: {
      size: 'md'
    }
  }
);

const avatarFallbackTextVariants = cva('font-medium', {
  variants: {
    size: {
      xs: 'text-[10px]',
      sm: 'text-xs',
      md: 'text-sm',
      lg: 'text-base',
      xl: 'text-lg',
      '2xl': 'text-xl',
      '3xl': 'text-2xl',
      '4xl': 'text-3xl'
    }
  },
  defaultVariants: {
    size: 'md'
  }
});

interface AvatarProps
  extends
    ComponentProps<typeof AvatarPrimitive.Root>,
    VariantProps<typeof avatarVariants> {}

function Avatar(props: AvatarProps) {
  const { className, size, ...rest } = props;

  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn(avatarVariants({ size }), className)}
      {...rest}
    />
  );
}

function AvatarImage(props: ComponentProps<typeof AvatarPrimitive.Image>) {
  const { className, onLoadingStatusChange, src, ...rest } = props;
  const resolvedSrc = useCachedImageSrc(src, {
    keepPreviousWhileLoading: true
  });
  if (!resolvedSrc) {
    return null;
  }

  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn('aspect-square size-full object-cover', className)}
      src={resolvedSrc}
      onLoadingStatusChange={(status) => {
        if (status === 'loaded') {
          markImageSrcLoaded(src ?? resolvedSrc);
        }
        onLoadingStatusChange?.(status);
      }}
      {...rest}
    />
  );
}

interface AvatarFallbackProps
  extends
    ComponentProps<typeof AvatarPrimitive.Fallback>,
    VariantProps<typeof avatarFallbackTextVariants> {
  colorClassName?: string;
  importantColor?: string;
}

function AvatarFallback(props: AvatarFallbackProps) {
  const { className, size, colorClassName, importantColor, style, ...rest } =
    props;
  const fallbackRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const fallback = fallbackRef.current;
    if (!fallback || !importantColor) {
      return;
    }

    fallback.style.setProperty('color', importantColor, 'important');

    return () => {
      fallback.style.removeProperty('color');
    };
  }, [importantColor, style]);

  return (
    <AvatarPrimitive.Fallback
      ref={fallbackRef}
      data-slot="avatar-fallback"
      className={cn(
        'flex size-full items-center justify-center rounded-full',
        colorClassName || 'bg-muted text-muted-foreground',
        avatarFallbackTextVariants({ size }),
        className
      )}
      style={style}
      {...rest}
    />
  );
}

interface UserAvatarProps extends VariantProps<typeof avatarVariants> {
  name: string;
  imageUrl?: string | null;
  className?: string;
  fallbackClassName?: string;
  style?: CSSProperties;
  color?: string | null;
  showSkeletonWhileImageLoading?: boolean;
  variant?: 'default' | 'soft';
}

type ImageStatus = 'idle' | 'loading' | 'loaded' | 'error';

function getImageStatus(imageUrl?: string | null): ImageStatus {
  if (!imageUrl) {
    return 'error';
  }

  return isImageSrcCached(imageUrl) ? 'loaded' : 'idle';
}

const UserAvatar = memo(function UserAvatar(props: UserAvatarProps) {
  const variant = props.variant ?? 'default';
  const colorClassName = variant === 'soft' ? AVATAR_COLOR_SOFT : AVATAR_COLOR;
  const customBg = props.color?.trim() || props.style?.backgroundColor;
  const dynamicForeground = customBg
    ? getContrastForeground(customBg)
    : undefined;
  const avatarStyle = customBg
    ? { ...props.style, backgroundColor: customBg }
    : props.style;
  const fallbackStyle = dynamicForeground
    ? { ...avatarStyle, color: dynamicForeground }
    : avatarStyle;
  const [imageLoadingStatus, setImageLoadingStatus] = useState<ImageStatus>(
    () => getImageStatus(props.imageUrl)
  );

  useEffect(() => {
    setImageLoadingStatus(getImageStatus(props.imageUrl));
  }, [props.imageUrl]);

  const shouldShowImageSkeleton =
    !!props.showSkeletonWhileImageLoading &&
    !!props.imageUrl &&
    imageLoadingStatus !== 'loaded' &&
    imageLoadingStatus !== 'error';

  return (
    <Avatar
      key={props.imageUrl ?? 'no-image'}
      size={props.size}
      className={props.className}
      style={avatarStyle}
    >
      {props.imageUrl && (
        <AvatarImage
          src={props.imageUrl}
          alt={props.name}
          loading="eager"
          decoding="sync"
          onLoadingStatusChange={setImageLoadingStatus}
        />
      )}
      {shouldShowImageSkeleton ? (
        <Skeleton className="absolute inset-0 rounded-full" />
      ) : (
        <AvatarFallback
          size={props.size}
          colorClassName={dynamicForeground ? undefined : colorClassName}
          className={props.fallbackClassName}
          delayMs={
            props.imageUrl && imageLoadingStatus !== 'error'
              ? AVATAR_IMAGE_FALLBACK_DELAY_MS
              : undefined
          }
          importantColor={dynamicForeground}
          style={fallbackStyle}
        >
          {getInitialsFromName(props.name)}
        </AvatarFallback>
      )}
    </Avatar>
  );
});

export { Avatar, AvatarImage, AvatarFallback, UserAvatar };
