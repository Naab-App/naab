import { Children, cloneElement, forwardRef, useMemo } from 'react';

import { cn } from '@/utils/common';

import type { ElementRef, HTMLAttributes, ReactElement } from 'react';

type AvatarGroupRef = ElementRef<'div'>;
type AvatarGroupProps = HTMLAttributes<HTMLDivElement> & {
  max?: number;
  spacing?: number;
};

export const AvatarGroup = forwardRef<AvatarGroupRef, AvatarGroupProps>(
  function AvatarGroup(props, ref) {
    const { className, children, max = 1, spacing = 10, ...rest } = props;

    const avatarItems = Children.toArray(children) as ReactElement[];

    const renderContent = useMemo(() => {
      return (
        <>
          {avatarItems.slice(0, max).map((child, index) => {
            return cloneElement(child, {
              className: cn(child.props.className, 'border-2 border-background'),
              style: {
                marginInlineStart: index === 0 ? 0 : -spacing,
                ...child.props.style
              }
            });
          })}
          {avatarItems.length > max && (
            <div
              className={cn(
                'relative flex items-center justify-center rounded-full border-2 border-background bg-muted',
                avatarItems[0].props.className
              )}
              style={{ marginInlineStart: -spacing }}
            >
              <p>+{avatarItems.length - max}</p>
            </div>
          )}
        </>
      );
    }, [avatarItems, max, spacing]);

    return (
      <div ref={ref} className={cn('relative flex', className)} {...rest}>
        {renderContent}
      </div>
    );
  }
);

