import * as React from 'react';

const FloatingLayerContainerContext = React.createContext<HTMLElement | null>(
  null
);

interface FloatingLayerProviderProps {
  container: HTMLElement | null;
  children: React.ReactNode;
}

export function FloatingLayerProvider(props: FloatingLayerProviderProps) {
  return (
    <FloatingLayerContainerContext.Provider value={props.container}>
      {props.children}
    </FloatingLayerContainerContext.Provider>
  );
}

export function useFloatingLayerContainer() {
  return React.useContext(FloatingLayerContainerContext);
}
