import type { PropsWithChildren } from 'react';

export function AuthPageWrapper(props: PropsWithChildren) {
  return (
    <div className="relative flex flex-col w-96 gap-y-6 rounded-lg max-sm: px-4">
      {props.children}
    </div>
  );
}
