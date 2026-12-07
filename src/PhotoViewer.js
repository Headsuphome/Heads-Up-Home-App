import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Image, Modal, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// A recall photo, full screen: pinch to zoom in and out, drag to look around, double-tap to
// zoom in on a spot (or back out), and ✕ or the back button to close. Built on React Native's
// own touch handling, so it needs no extra libraries.

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
const DOUBLE_TAP_MS = 300;
const TAP_MS = 250;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const distance = ([a, b]) => Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
const midpoint = ([a, b]) => ({ x: (a.pageX + b.pageX) / 2, y: (a.pageY + b.pageY) / 2 });

export default function PhotoViewer({ uri, visible, onClose, label, credit }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const view = useRef({ s: 1, x: 0, y: 0 }); // where the photo is right now
  const gesture = useRef({ mode: null, moved: false, downAt: 0, lastTap: 0 });
  const screen = useRef({ width, height });
  screen.current = { width, height };

  // Keep the zoomed photo covering the screen: no dragging it off into the black.
  const bounded = (s, x, y) => {
    const maxX = (screen.current.width * (s - 1)) / 2;
    const maxY = (screen.current.height * (s - 1)) / 2;
    return { s, x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) };
  };

  const show = (s, x, y) => {
    view.current = bounded(s, x, y);
    scale.setValue(view.current.s);
    tx.setValue(view.current.x);
    ty.setValue(view.current.y);
  };

  const glide = (s, x, y) => {
    view.current = bounded(s, x, y);
    const spring = (value, toValue) => Animated.spring(value, { toValue, useNativeDriver: true, friction: 8, tension: 60 });
    Animated.parallel([spring(scale, view.current.s), spring(tx, view.current.x), spring(ty, view.current.y)]).start();
  };

  // Every time it opens, start from the whole photo.
  useEffect(() => {
    if (visible) show(1, 0, 0);
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      gesture.current.mode = null;
      gesture.current.moved = false;
      gesture.current.downAt = Date.now();
    },
    onPanResponderMove: (evt, gs) => {
      const g = gesture.current;
      const touches = evt.nativeEvent.touches;
      if (touches.length >= 2) {
        // Pinch: zoom around the point between the two fingers, and follow it as they move.
        const d = distance(touches);
        const m = midpoint(touches);
        if (g.mode !== 'pinch') {
          g.mode = 'pinch';
          g.startDist = d || 1;
          g.startMid = m;
          g.base = { ...view.current };
          g.focal = { x: m.x - screen.current.width / 2, y: m.y - screen.current.height / 2 };
        }
        g.moved = true;
        const b = g.base;
        const s = clamp(b.s * (d / g.startDist), 1, MAX_SCALE);
        const x = g.focal.x - (g.focal.x - b.x) * (s / b.s) + (m.x - g.startMid.x);
        const y = g.focal.y - (g.focal.y - b.y) * (s / b.s) + (m.y - g.startMid.y);
        show(s, x, y);
      } else if (touches.length === 1) {
        // One finger: look around a zoomed-in photo.
        if (g.mode !== 'pan') {
          g.mode = 'pan';
          g.base = { ...view.current };
          g.panFrom = { dx: gs.dx, dy: gs.dy };
        }
        if (Math.abs(gs.dx) > 6 || Math.abs(gs.dy) > 6) g.moved = true;
        if (view.current.s > 1) {
          show(g.base.s, g.base.x + gs.dx - g.panFrom.dx, g.base.y + gs.dy - g.panFrom.dy);
        }
      }
    },
    onPanResponderRelease: (evt) => {
      const g = gesture.current;
      const now = Date.now();
      const tapped = !g.moved && now - g.downAt < TAP_MS;
      g.mode = null;
      if (tapped) {
        if (now - g.lastTap < DOUBLE_TAP_MS) {
          g.lastTap = 0;
          if (view.current.s > 1.05) {
            glide(1, 0, 0);
          } else {
            const fx = evt.nativeEvent.pageX - screen.current.width / 2;
            const fy = evt.nativeEvent.pageY - screen.current.height / 2;
            glide(DOUBLE_TAP_SCALE, -fx * (DOUBLE_TAP_SCALE - 1), -fy * (DOUBLE_TAP_SCALE - 1));
          }
        } else {
          g.lastTap = now;
        }
      } else if (view.current.s < 1.05) {
        glide(1, 0, 0); // pinched back out past the whole photo: settle on it
      }
    },
    onPanResponderTerminate: () => {
      gesture.current.mode = null;
    },
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent transparent={false}>
      <View style={styles.backdrop}>
        <Animated.View
          {...responder.panHandlers}
          style={{ width, height, transform: [{ translateX: tx }, { translateY: ty }, { scale }] }}
        >
          <Image source={{ uri }} style={{ width, height }} resizeMode="contain" accessibilityLabel={label} />
        </Animated.View>

        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close photo"
          hitSlop={12}
          style={[styles.close, { top: insets.top + 12 }]}
        >
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </Pressable>

        <View pointerEvents="none" style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.hint}>Pinch to zoom · Double-tap to zoom in or out</Text>
          {credit ? <Text style={styles.credit}>{credit}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  close: {
    position: 'absolute', right: 16, width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center',
  },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: 4, paddingHorizontal: 24 },
  hint: { color: '#E5E7EB', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  credit: { color: '#9CA3AF', fontSize: 12, textAlign: 'center' },
});
