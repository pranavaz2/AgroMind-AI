/**
 * DrawerNavigator.js
 * ──────────────────
 * Wraps the BottomTabNavigator in a pure React Native Animated drawer.
 * No @react-navigation/drawer, no react-native-reanimated required.
 *
 * DrawerActions is in its own file (DrawerActions.js) to avoid
 * a circular dependency through BottomTabNavigator → screens.
 */

import React, { useRef, useState, useCallback } from 'react';
import { View } from 'react-native';
import BottomTabNavigator from './BottomTabNavigator';
import DrawerContainer from '../components/DrawerContainer';
import CustomDrawerContent from '../components/CustomDrawerContent';
import { DrawerContext } from '../context/DrawerContext';

export default function DrawerNavigator() {
  const drawerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => {
    drawerRef.current?.open();
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    drawerRef.current?.close();
    setIsOpen(false);
  }, []);

  return (
    <DrawerContext.Provider value={{ open, close, isOpen }}>
      <DrawerContainer
        ref={drawerRef}
        drawerContent={
          <CustomDrawerContent onClose={close} />
        }
      >
        <View style={{ flex: 1 }}>
          <BottomTabNavigator />
        </View>
      </DrawerContainer>
    </DrawerContext.Provider>
  );
}
