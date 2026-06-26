/**
 * DrawerContainer.js
 * ──────────────────
 * A zero-Reanimated custom drawer built with React Native's core Animated API.
 * This replaces @react-navigation/drawer entirely so the app works in Expo Go
 * without triggering the ReanimatedModule native initialization crash.
 *
 * Usage:
 *   const drawerRef = useRef();
 *   <DrawerContainer ref={drawerRef} drawerContent={<CustomDrawerContent onClose={() => drawerRef.current.close()} />}>
 *     {children}
 *   </DrawerContainer>
 *   // Open drawer:  drawerRef.current.open()
 *   // Close drawer: drawerRef.current.close()
 */

import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';

const DRAWER_WIDTH = Dimensions.get('window').width * 0.82;
const ANIMATION_DURATION = 260;

const DrawerContainer = forwardRef(function DrawerContainer(
  { children, drawerContent },
  ref
) {
  const [visible, setVisible] = useState(false);
  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  const open = () => {
    setVisible(true);
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 0,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const close = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -DRAWER_WIDTH,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
    ]).start(() => setVisible(false));
  };

  // Expose open/close to parent via ref
  useImperativeHandle(ref, () => ({ open, close }));

  return (
    <View style={styles.root}>
      {/* Main content */}
      {children}

      {/* Drawer Modal (rendered above main content) */}
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={close}
        statusBarTranslucent
      >
        {/* Dim overlay */}
        <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={close} />
        </Animated.View>

        {/* Sliding drawer panel */}
        <Animated.View style={[styles.drawerPanel, { transform: [{ translateX }] }]}>
          {drawerContent}
        </Animated.View>
      </Modal>
    </View>
  );
});

export default DrawerContainer;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  drawerPanel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: '#121212',
    elevation: 24,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
});
