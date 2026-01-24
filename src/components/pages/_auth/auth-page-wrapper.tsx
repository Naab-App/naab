import type { PropsWithChildren } from 'react';

export function AuthPageWrapper(props: PropsWithChildren) {
  return (
    <div className="relative flex flex-col w-full sm:w-96 gap-y-4 sm:gap-y-6 rounded-lg px-4 sm:px-0">
      {props.children}
    </div>
  );
}
