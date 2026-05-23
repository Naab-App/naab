import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export type TruncateTextElement = 'span' | 'p';

interface TruncateTextSharedProps {
  children: ReactNode;
  title?: string;
}

export type TruncateTextProps =
  | (TruncateTextSharedProps &
      Omit<ComponentPropsWithoutRef<'span'>, 'children' | 'title'> & {
        as?: 'span';
      })
  | (TruncateTextSharedProps &
      Omit<ComponentPropsWithoutRef<'p'>, 'children' | 'title'> & {
        as: 'p';
      });

export interface UseTruncateTextOptions {
  children: ReactNode;
  title?: string;
}
