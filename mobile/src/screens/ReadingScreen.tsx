import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import {
  TeleprompterEngine,
  type EnginePlaybackState,
} from '../engine/teleprompterEngine';
import { colors, radii, spacing } from '../theme/tokens';
import type { ScriptRecord, TeleprompterSettings } from '../types/models';

interface ReadingScreenProps {
  script: ScriptRecord | null;
  settings: TeleprompterSettings;
  onUpdateSettings: (patch: Partial<TeleprompterSettings>) => Promise<void>;
  onPersistPosition: (scriptId: string, ratio: number) => Promise<void>;
  onClose: () => void;
}

export function ReadingScreen({
  script,
  settings,
  onUpdateSettings,
  onPersistPosition,
  onClose,
}: ReadingScreenProps) {
  const engineRef = useRef(new TeleprompterEngine());
  const translateY = useSharedValue(0);
  const readingLineY = useSharedValue(settings.readingLineRatio);
  const dragBaseY = useSharedValue(0);

  const [playbackState, setPlaybackState] = useState<EnginePlaybackState>('idle');
  const [countdown, setCountdown] = useState(0);
  const [progress, setProgress] = useState(
    settings.rememberPosition && script ? script.lastPositionRatio : 0
  );
  const [controlsVisible, setControlsVisible] = useState(true);
  const [viewportH, setViewportH] = useState(600);

  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const contentHRef = useRef(0);
  const scriptIdRef = useRef(script?.id ?? null);
  scriptIdRef.current = script?.id ?? null;

  useEffect(() => {
    const engine = engineRef.current;
    engine.configure({
      wpm: settings.wpm,
      countdownSeconds: settings.countdownSeconds,
      autoStartAfterCountdown: settings.autoStartAfterCountdown,
    });
  }, [settings.wpm, settings.countdownSeconds, settings.autoStartAfterCountdown]);

  useEffect(() => {
    readingLineY.value = settings.readingLineRatio;
  }, [settings.readingLineRatio, readingLineY]);

  useEffect(() => {
    const engine = engineRef.current;
    if (playbackState !== 'playing' && playbackState !== 'countdown') {
      lastTimeRef.current = null;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      return;
    }

    const loop = (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const snap = engine.tick(dt);
      translateY.value = -snap.offsetPx;
      setProgress(snap.progress);
      setCountdown(snap.countdownRemaining);

      if (snap.state !== playbackState) {
        setPlaybackState(snap.state);
        if (snap.state === 'completed' && scriptIdRef.current) {
          void onPersistPosition(scriptIdRef.current, 0);
        }
        return;
      }
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playbackState, onPersistPosition, translateY]);

  function handleViewportLayout(e: LayoutChangeEvent) {
    const h = e.nativeEvent.layout.height;
    setViewportH(h);
    const snap = engineRef.current.setLayoutMetrics({
      contentHeight: contentHRef.current,
      viewportHeight: h,
      wordCount: script?.wordCount ?? 0,
    });
    translateY.value = -snap.offsetPx;
  }

  function handleContentLayout(e: LayoutChangeEvent) {
    contentHRef.current = e.nativeEvent.layout.height;
    const snap = engineRef.current.setLayoutMetrics({
      contentHeight: e.nativeEvent.layout.height,
      viewportHeight: viewportH,
      wordCount: script?.wordCount ?? 0,
    });
    if (settings.rememberPosition && script && script.lastPositionRatio > 0 && playbackState === 'idle') {
      const resumed = engineRef.current.seekToProgress(script.lastPositionRatio);
      translateY.value = -resumed.offsetPx;
      setProgress(resumed.progress);
    } else {
      translateY.value = -snap.offsetPx;
    }
  }

  function handleTogglePlay() {
    const snap = engineRef.current.togglePlayPause();
    setPlaybackState(snap.state);
    setCountdown(snap.countdownRemaining);
    if (snap.state === 'paused' && settings.rememberPosition && scriptIdRef.current) {
      void onPersistPosition(scriptIdRef.current, snap.progress);
    }
  }

  function handleRestart() {
    const snap = engineRef.current.restart();
    translateY.value = 0;
    setProgress(0);
    setCountdown(0);
    setPlaybackState(snap.state);
  }

  // Drag gesture to reposition the reading guide band vertically
  const guidePan = Gesture.Pan()
    .onStart(() => {
      dragBaseY.value = readingLineY.value;
    })
    .onUpdate((ev) => {
      const nextRatio = Math.max(0.15, Math.min(0.6, dragBaseY.value + ev.translationY / viewportH));
      readingLineY.value = nextRatio;
    });

  // Tap-to-toggle playback controls
  const tapGesture = Gesture.Tap()
    .runOnJS(true)
    .onEnd(() => {
      setControlsVisible((v) => !v);
    });

  const scriptAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { scaleX: settings.mirrorText ? -1 : 1 },
    ],
  }));

  const guideAnimatedStyle = useAnimatedStyle(() => ({
    top: readingLineY.value * viewportH,
  }));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.darkSurface }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityLabel="Close reading studio"
          onPress={() => {
            if (settings.rememberPosition && scriptIdRef.current) {
              void onPersistPosition(scriptIdRef.current, progress);
            }
            onClose();
          }}
          style={styles.iconBtn}
        >
          <Text style={styles.iconText}>✕</Text>
        </Pressable>

        <View style={styles.metaGroup}>
          <Text style={styles.metaAccent}>{settings.wpm} WPM</Text>
          <Text style={styles.metaText}>{Math.round(progress * 100)}%</Text>
        </View>

        <Pressable
          accessibilityLabel="Toggle controls"
          onPress={() => setControlsVisible((v) => !v)}
          style={styles.iconBtn}
        >
          <Text style={styles.iconText}>≡</Text>
        </Pressable>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.max(2, Math.round(progress * 100))}%` }]} />
      </View>

      <GestureDetector gesture={tapGesture}>
        <View style={styles.canvas} onLayout={handleViewportLayout}>
          {/* Subtle draggable current-reading-line indicator */}
          <GestureDetector gesture={guidePan}>
            <Animated.View style={[styles.readingLineBand, guideAnimatedStyle]}>
              <View style={styles.guideBar} />
            </Animated.View>
          </GestureDetector>

          {playbackState === 'countdown' ? (
            <View style={styles.centerOverlay}>
              <Text style={styles.countdownLabel}>STARTING IN</Text>
              <Text style={styles.countdownNumber}>{countdown}</Text>
              <Text style={styles.countdownSub}>Look at the camera lens</Text>
            </View>
          ) : playbackState === 'completed' ? (
            <View style={styles.centerOverlay}>
              <Text style={styles.completeTitle}>Script complete</Text>
              <Text style={styles.countdownSub}>
                {script?.wordCount ?? 0} words read at {settings.wpm} WPM
              </Text>
              <Pressable style={styles.playBtn} onPress={handleRestart}>
                <Text style={styles.playBtnText}>Restart</Text>
              </Pressable>
            </View>
          ) : (
            <Animated.View
              style={[
                styles.scriptContainer,
                { paddingTop: viewportH * settings.readingLineRatio },
                scriptAnimatedStyle,
              ]}
              onLayout={handleContentLayout}
            >
              <Text
                onPress={handleTogglePlay}
                style={[
                  styles.scriptText,
                  {
                    fontSize: settings.fontSize,
                    fontWeight: settings.fontWeight,
                    textAlign: settings.textAlign,
                    lineHeight: Math.round(settings.fontSize * settings.lineSpacing),
                    color: settings.textColor,
                  },
                ]}
              >
                {script?.content || 'Add script text in Script Studio to begin reading.'}
              </Text>
            </Animated.View>
          )}
        </View>
      </GestureDetector>

      {controlsVisible && (
        <View style={styles.dock}>
          <View style={styles.dockTop}>
            <Pressable
              style={styles.smallCtrl}
              onPress={() => void onUpdateSettings({ wpm: Math.max(60, settings.wpm - 10) })}
            >
              <Text style={styles.smallCtrlText}>−10</Text>
            </Pressable>
            <Pressable
              style={styles.smallCtrl}
              onPress={() => void onUpdateSettings({ wpm: Math.min(300, settings.wpm + 10) })}
            >
              <Text style={styles.smallCtrlText}>+10</Text>
            </Pressable>
            <Pressable
              style={styles.smallCtrl}
              onPress={() => void onUpdateSettings({ fontSize: Math.max(20, settings.fontSize - 2) })}
            >
              <Text style={styles.smallCtrlText}>A-</Text>
            </Pressable>
            <Pressable
              style={styles.smallCtrl}
              onPress={() => void onUpdateSettings({ fontSize: Math.min(52, settings.fontSize + 2) })}
            >
              <Text style={styles.smallCtrlText}>A+</Text>
            </Pressable>
          </View>

          <View style={styles.dockMain}>
            <Pressable style={styles.iconBtn} onPress={handleRestart} accessibilityLabel="Restart">
              <Text style={styles.iconText}>↺</Text>
            </Pressable>
            <Pressable style={styles.playBtn} onPress={handleTogglePlay}>
              <Text style={styles.playBtnText}>
                {playbackState === 'playing' ? 'Pause' : 'Play'}
              </Text>
            </Pressable>
            <Text style={styles.stateLabel}>{playbackState.toUpperCase()}</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: radii.sm,
    backgroundColor: colors.darkSurfaceContainer,
    borderWidth: 1,
    borderColor: colors.darkOutlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { color: colors.darkOnSurface, fontSize: 16 },
  metaGroup: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  metaAccent: { color: colors.darkPrimary, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  metaText: { color: colors.darkOnSurfaceVariant, fontSize: 13, fontVariant: ['tabular-nums'] },
  progressTrack: {
    marginHorizontal: spacing.xl,
    height: 4,
    backgroundColor: colors.darkSurfaceHigh,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.darkPrimary },
  canvas: {
    flex: 1,
    overflow: 'hidden',
    paddingHorizontal: spacing.xl,
  },
  readingLineBand: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    height: 44,
    justifyContent: 'center',
    zIndex: 10,
  },
  guideBar: {
    height: 2,
    backgroundColor: colors.accent,
    opacity: 0.7,
    borderRadius: 1,
  },
  scriptContainer: {
    paddingBottom: 160,
  },
  scriptText: {
    includeFontPadding: false,
  },
  centerOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  countdownLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.8,
    color: colors.darkOnSurfaceVariant,
  },
  countdownNumber: {
    fontSize: 80,
    fontWeight: '700',
    color: colors.darkPrimary,
    fontVariant: ['tabular-nums'],
  },
  countdownSub: {
    fontSize: 14,
    color: colors.darkOnSurfaceVariant,
  },
  completeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.darkOnSurface,
  },
  dock: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  dockTop: {
    flexDirection: 'row',
    gap: spacing.xs,
    justifyContent: 'center',
  },
  smallCtrl: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.sm,
    backgroundColor: colors.darkSurfaceContainer,
    borderWidth: 1,
    borderColor: colors.darkOutlineVariant,
  },
  smallCtrlText: { color: colors.darkOnSurface, fontSize: 12, fontWeight: '600' },
  dockMain: {
    backgroundColor: colors.darkSurfaceContainer,
    borderWidth: 1,
    borderColor: colors.darkOutlineVariant,
    borderRadius: radii.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playBtn: {
    minWidth: 112,
    minHeight: 44,
    backgroundColor: colors.darkPrimary,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  playBtnText: { color: colors.darkOnPrimary, fontSize: 14, fontWeight: '700' },
  stateLabel: {
    minWidth: 68,
    textAlign: 'right',
    fontSize: 11,
    color: colors.darkOnSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
});
