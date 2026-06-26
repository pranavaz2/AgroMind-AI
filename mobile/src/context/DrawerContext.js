import React, { createContext, useContext } from 'react';

export const DrawerContext = createContext(null);

export function useDrawer() {
  const context = useContext(DrawerContext);
  if (!context) {
    return {
      open: () => console.warn('useDrawer used outside DrawerProvider'),
      close: () => {},
      isOpen: false,
    };
  }
  return context;
}
