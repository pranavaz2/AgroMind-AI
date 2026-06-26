/**
 * DrawerNavigator.js
 * ──────────────────
 * Wraps the BottomTabNavigator in a pure React Native Animated drawer.
 * No @react-navigation/drawer, no react-native-reanimated required.
 * This keeps Expo Go happy while providing the same slide-in UX.
 */

import React, { useRef } from 'react';
import { View } from 'react-native';
import BottomTabNavigator from './BottomTabNavigator';
import DrawerContainer from '../components/DrawerContainer';
import CustomDrawerContent from '../components/CustomDrawerContent';

// Global singleton so any screen can call DrawerNavigator.open()
// without needing prop drilling.
let _drawerRef = null;
export const DrawerActions = {
  open: () => _drawerRef && _drawerRef.open(),
  close: () => _drawerRef && _drawerRef.close(),
};

export default function DrawerNavigator() {
  const drawerRef = useRef(null);

  // Register global ref once mounted
  const onRef = (ref) => {
    drawerRef.current = ref;
    _drawerRef = ref;
  };

  return (
    <DrawerContainer
      ref={onRef}
      drawerContent={
        <CustomDrawerContent onClose={() => drawerRef.current && drawerRef.current.close()} />
      }
    >
      <View style={{ flex: 1 }}>
        <BottomTabNavigator />
      </View>
    </DrawerContainer>
  );
}
