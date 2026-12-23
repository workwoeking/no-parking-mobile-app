import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/theme';
import { AppIcon, IconName } from './AppIcon';

const TAB_ICONS: Record<string, IconName> = {
  Dashboard: 'dashboard',
  Vehicles: 'car',
  Scanner: 'scan',
  Register: 'plus',
};

export function LiquidGlassTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [barWidth, setBarWidth] = useState(0);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  const translateX = useRef(new Animated.Value(0)).current;
  const pillScale = useRef(new Animated.Value(1)).current;
  const dragStartX = useRef(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  const tabCount = state.routes.length;
  const horizontalPadding = 6;
  const slotWidth =
    barWidth > 0 ? (barWidth - horizontalPadding * 2) / tabCount : 0;
  const slotWidthRef = useRef(slotWidth);
  slotWidthRef.current = slotWidth;

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (slotWidth > 0 && draggingIndex === null) {
      Animated.spring(translateX, {
        toValue: state.index * slotWidth,
        useNativeDriver: true,
        stiffness: 220,
        damping: 22,
        mass: 0.85,
      }).start();
    }
  }, [state.index, slotWidth, draggingIndex, translateX]);

  const navigateToIndex = (targetIndex: number) => {
    const currentState = stateRef.current;
    const clamped = Math.max(
      0,
      Math.min(currentState.routes.length - 1, targetIndex),
    );
    const route = currentState.routes[clamped];
    if (!route) {
      return;
    }
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (clamped !== currentState.index && !event.defaultPrevented) {
      navigation.navigate(route.name);
    }
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, gestureState) =>
          Math.abs(gestureState.dx) > 8 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onPanResponderGrant: () => {
          const sw = slotWidthRef.current;
          dragStartX.current = stateRef.current.index * sw;
          setDraggingIndex(stateRef.current.index);
          Animated.spring(pillScale, {
            toValue: 1.07,
            useNativeDriver: true,
            stiffness: 280,
            damping: 20,
          }).start();
        },
        onPanResponderMove: (_evt, gestureState) => {
          const sw = slotWidthRef.current;
          if (sw <= 0) {
            return;
          }
          const maxX = (stateRef.current.routes.length - 1) * sw;
          const nextX = Math.max(
            0,
            Math.min(maxX, dragStartX.current + gestureState.dx),
          );
          translateX.setValue(nextX);
          const hoveredIndex = Math.round(nextX / sw);
          setDraggingIndex(hoveredIndex);
        },
        onPanResponderRelease: (_evt, gestureState) => {
          const sw = slotWidthRef.current;
          Animated.spring(pillScale, {
            toValue: 1,
            useNativeDriver: true,
            stiffness: 260,
            damping: 20,
          }).start();

          if (sw <= 0) {
            setDraggingIndex(null);
            return;
          }

          const maxX = (stateRef.current.routes.length - 1) * sw;
          const finalX = Math.max(
            0,
            Math.min(maxX, dragStartX.current + gestureState.dx),
          );
          let targetIndex = Math.round(finalX / sw);

          // Respect quick flick velocity
          if (
            Math.abs(gestureState.vx) > 0.45 &&
            targetIndex === stateRef.current.index
          ) {
            targetIndex =
              gestureState.vx > 0
                ? Math.min(stateRef.current.routes.length - 1, targetIndex + 1)
                : Math.max(0, targetIndex - 1);
          }

          setDraggingIndex(null);
          Animated.spring(translateX, {
            toValue: targetIndex * sw,
            useNativeDriver: true,
            stiffness: 220,
            damping: 22,
            mass: 0.85,
          }).start();
          navigateToIndex(targetIndex);
        },
        onPanResponderTerminate: () => {
          const sw = slotWidthRef.current;
          setDraggingIndex(null);
          Animated.parallel([
            Animated.spring(pillScale, {
              toValue: 1,
              useNativeDriver: true,
            }),
            Animated.spring(translateX, {
              toValue: stateRef.current.index * sw,
              useNativeDriver: true,
            }),
          ]).start();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  if (keyboardVisible) {
    return null;
  }

  const activeVisualIndex =
    draggingIndex !== null ? draggingIndex : state.index;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(insets.bottom, 10) + 6 }]}
    >
      <View
        style={styles.glassOuter}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
      >
        {/* Top specular glass sheen */}
        <View style={styles.specularHighlight} pointerEvents="none" />

        {/* Sliding liquid pill behind active tab */}
        {slotWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.liquidPill,
              {
                width: slotWidth - 4,
                transform: [{ translateX }, { scale: pillScale }],
              },
            ]}
          />
        )}

        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title ?? route.name;
            const isFocused = activeVisualIndex === index;
            const iconName = TAB_ICONS[route.name] ?? 'dashboard';

            const onPress = () => {
              navigateToIndex(index);
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                onPress={onPress}
                onLongPress={onLongPress}
                activeOpacity={0.75}
                style={styles.tabItem}
              >
                <AppIcon
                  name={iconName}
                  size={20}
                  color={isFocused ? colors.primary : '#475569'}
                  strokeWidth={isFocused ? 2.4 : 1.9}
                />
                <Text
                  style={[styles.label, isFocused && styles.labelActive]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  glassOuter: {
    width: '100%',
    height: 66,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.80)',
    borderWidth: 1.25,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 6,
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOpacity: 0.14,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  specularHighlight: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  liquidPill: {
    position: 'absolute',
    left: 8,
    top: 6,
    bottom: 6,
    borderRadius: 28,
    backgroundColor: 'rgba(29, 78, 216, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.88)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
  },
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.1,
  },
  labelActive: {
    color: colors.primary,
    fontWeight: '800',
  },
});
