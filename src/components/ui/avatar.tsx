import * as React from 'react';

import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/utils/common';

// Unified primary color for all avatars - uses CSS variable for theme consistency
const AVATAR_COLOR = 'bg-primary text-white';
const AVATAR_COLOR_SOFT = 'bg-primary/10 text-primary ring-1 ring-primary/20';

export function getAvatarColorFromName(_name: string): string {
  return AVATAR_COLOR;
}

export function getAvatarColorSoftFromName(_name: string): string {
  return AVATAR_COLOR_SOFT;
}

export function getInitialsFromName(name: string): string {
  if (!name || name.trim() === '') return '?';
  return name.trim()[0].toUpperCase();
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
  extends React.ComponentProps<typeof AvatarPrimitive.Root>,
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

function AvatarImage({
  className,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn('aspect-square size-full object-cover', className)}
      {...props}
    />
  );
}

interface AvatarFallbackProps
  extends React.ComponentProps<typeof AvatarPrimitive.Fallback>,
    VariantProps<typeof avatarFallbackTextVariants> {
  colorClassName?: string;
}

function AvatarFallback(props: AvatarFallbackProps) {
  const { className, size, colorClassName, ...rest } = props;
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        'flex size-full items-center justify-center rounded-full',
        colorClassName || 'bg-muted text-muted-foreground',
        avatarFallbackTextVariants({ size }),
        className
      )}
      {...rest}
    />
  );
}

interface UserAvatarProps extends VariantProps<typeof avatarVariants> {
  name: string;
  imageUrl?: string | null;
  className?: string;
  fallbackClassName?: string;
  style?: React.CSSProperties;
  /**
   * Avatar color variant:
   * - 'default': solid primary background with white text
   * - 'soft': light primary background with primary text (pastel style)
   */
  variant?: 'default' | 'soft';
}

function UserAvatar(props: UserAvatarProps) {
  const initials = getInitialsFromName(props.name);
  const variant = props.variant ?? 'default';
  const colorClassName = variant === 'soft' 
    ? getAvatarColorSoftFromName(props.name) 
    : getAvatarColorFromName(props.name);

  return (
    <Avatar size={props.size} className={props.className} style={props.style}>
      {props.imageUrl && (
        <AvatarImage src={props.imageUrl} alt={props.name} />
      )}
      <AvatarFallback
        size={props.size}
        colorClassName={props.style?.backgroundColor ? 'text-white' : colorClassName}
        className={props.fallbackClassName}
        style={props.style}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  UserAvatar,
  avatarVariants,
  avatarFallbackTextVariants
};
