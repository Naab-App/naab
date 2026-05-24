import { createContext, useContext, type ReactNode } from 'react';

const FloatingLayerContainerContext = createContext<HTMLElement | null>(null);

export function FloatingLayerProvider(props: {
  container: HTMLElement | null;
  children: ReactNode;
}) {
  return (
    <FloatingLayerContainerContext.Provider value={props.container}>
      {props.children}
    </FloatingLayerContainerContext.Provider>
  );
}

export function useFloatingLayerContainer() {
  return useContext(FloatingLayerContainerContext);
}
