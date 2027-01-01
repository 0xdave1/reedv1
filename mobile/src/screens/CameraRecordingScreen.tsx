import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  isIosCameraModuleAvailable,
  ReedCameraPreview,
  requestCameraPermissionsAsync,
  saveVideoToPhotosAsync,
} from '../../modules/reed-ios-camera';
import { colors, radii, spacing } from '../theme/tokens';
import {
  formatTimerClock,
  type RecordingTake,
  type ScriptRecord,
  type TeleprompterSettings,
} from '../types/models';

interface CameraRecordingScreenProps {
  script: ScriptRecord | null;
  settings: TeleprompterSettings;
  onUpdateSettings: (patch: Partial<TeleprompterSettings>) => Promise<void>;
  onLaunchAndroidOverlay: () => void;
  onRecordingComplete: (take: RecordingTake) => void;
  onClose: () => void;
}

export function CameraRecordingScreen({
  script,
  settings,
  onUpdateSettings,
  onLaunchAndroidOverlay,
  onRecordingComplete,
  onClose,
}: CameraRecordingScreenProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [permissionGranted, setPermissionGranted] = useState(Platform.OS !== 'ios');
  const [lastUri, setLastUri] = useState<string | null>(null);
  const [isScrolling, setIsScrolling] = useState(false);

  const hasNativeIosCam = isIosCameraModuleAvailable();

  useEffect(() => {
    if (Platform.OS === 'ios' && hasNativeIosCam) {
      void requestCameraPermissionsAsync().then((status) => {
        setPermissionGranted(status.camera === 'granted' && status.microphone === 'granted');
      });
    }
  }, [hasNativeIosCam]);

  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  async function handleSaveLastTake() {
    if (!lastUri) return;
    try {
      await saveVideoToPhotosAsync(lastUri);
      Alert.alert('Saved', 'Video take saved to your Photo Library.');
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : 'Unable to save video.');
    }
  }

  return (
    <View style={styles.root}>
      {/* Real iOS Swift AVFoundation Live Camera Preview */}
      {hasNativeIosCam && permissionGranted ? (
        <ReedCameraPreview
          style={StyleSheet.absoluteFill}
          lens={settings.cameraLens}
          isRecording={isRecording}
          onRecordingFinished={({ nativeEvent }) => {
            setIsRecording(false);
            setLastUri(nativeEvent.uri);
            onRecordingComplete({
              id: `take-${Date.now()}`,
              scriptId: script?.id ?? 'unknown',
              scriptTitle: script?.title ?? 'Script',
              uri: nativeEvent.uri,
              durationSec: nativeEvent.durationSec,
              createdAt: Date.now(),
              savedToLibrary: false,
            });
          }}
          onCameraError={({ nativeEvent }) => {
            setIsRecording(false);
            Alert.alert('Camera error', nativeEvent.message);
          }}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallbackBg]}>
          <View style={styles.fallbackCard}>
            <Text style={styles.fallbackTitle}>
              {Platform.OS === 'android'
                ? 'System-Wide Floating Overlay'
                : !permissionGranted
                ? 'Camera & Microphone Access Needed'
                : 'Native iOS Camera Module Ready'}
            </Text>
            <Text style={styles.fallbackText}>
              {Platform.OS === 'android'
                ? 'On Android, launch REED’s native Kotlin floating window and record with your preferred camera app.'
                : !permissionGranted
                ? 'Enable Camera and Microphone permissions in iOS Settings to record with AVFoundation.'
                : 'Build with EAS development build (`expo run:ios`) to activate the AVFoundation live camera preview.'}
            </Text>
            {Platform.OS === 'android' && (
              <Pressable style={styles.primaryBtn} onPress={onLaunchAndroidOverlay}>
                <Text style={styles.primaryBtnText}>Start Floating Overlay</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Top Controls + Lens-Adjacent Script Overlay */}
      <SafeAreaView style={styles.overlayTop}>
        <View style={styles.topRow}>
          <Pressable style={styles.circleBtn} onPress={onClose} accessibilityLabel="Close camera">
            <Text style={styles.btnIcon}>✕</Text>
          </Pressable>

          <View style={styles.timerBadge}>
            <View
              style={[
                styles.recDot,
                { backgroundColor: isRecording ? colors.recording : colors.outline },
              ]}
            />
            <Text style={styles.timerText}>{formatTimerClock(elapsedSec)}</Text>
          </View>

          <Pressable
            style={styles.circleBtn}
            onPress={() =>
              void onUpdateSettings({
                cameraLens: settings.cameraLens === 'front' ? 'back' : 'front',
              })
            }
            accessibilityLabel="Switch camera lens"
          >
            <Text style={styles.btnIcon}>⇄</Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.scriptBox,
            { backgroundColor: `rgba(18, 20, 18, ${settings.backgroundOpacity})` },
          ]}
        >
          <View style={styles.scriptHeader}>
            <Text style={styles.scriptWpm}>{settings.wpm} WPM</Text>
            <Pressable onPress={() => setIsScrolling((s) => !s)}>
              <Text style={styles.scriptToggle}>{isScrolling ? 'Pause scroll' : 'Scroll'}</Text>
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: 150 }} showsVerticalScrollIndicator={false}>
            <Text
              style={{
                color: settings.textColor,
                fontSize: Math.max(16, settings.fontSize - 8),
                lineHeight: Math.round(Math.max(16, settings.fontSize - 8) * settings.lineSpacing),
              }}
            >
              {script?.content || 'Select a script to display beside the camera lens.'}
            </Text>
          </ScrollView>
        </View>
      </SafeAreaView>

      {/* Bottom Recording Controls */}
      <SafeAreaView style={styles.bottomBar}>
        <Pressable
          style={styles.circleBtn}
          onPress={() => setIsScrolling((s) => !s)}
          accessibilityLabel="Pause or resume scrolling"
        >
          <Text style={styles.btnIcon}>{isScrolling ? '❚❚' : '▶'}</Text>
        </Pressable>

        <Pressable
          accessibilityLabel={isRecording ? 'Stop recording' : 'Start recording'}
          onPress={() => {
            if (!hasNativeIosCam) {
              Alert.alert(
                'Development build required',
                'Native camera recording requires compiling the Expo dev client (`eas build --profile development`).'
              );
              return;
            }
            if (!isRecording) setElapsedSec(0);
            setIsRecording((r) => !r);
          }}
          style={styles.shutterOuter}
        >
          <View style={isRecording ? styles.shutterStop : styles.shutterRec} />
        </Pressable>

        {lastUri ? (
          <Pressable style={styles.saveChip} onPress={handleSaveLastTake}>
            <Text style={styles.saveChipText}>Save</Text>
          </Pressable>
        ) : (
          <View style={{ width: 52 }} />
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.darkSurfaceLowest },
  fallbackBg: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.darkSurface,
  },
  fallbackCard: {
    backgroundColor: colors.darkSurfaceContainer,
    borderWidth: 1,
    borderColor: colors.darkOutlineVariant,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
    maxWidth: 340,
  },
  fallbackTitle: { fontSize: 17, fontWeight: '700', color: colors.darkOnSurface },
  fallbackText: { fontSize: 14, lineHeight: 20, color: colors.darkOnSurfaceVariant },
  primaryBtn: {
    minHeight: 44,
    backgroundColor: colors.darkPrimary,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: colors.darkOnPrimary, fontSize: 14, fontWeight: '700' },
  overlayTop: { paddingHorizontal: spacing.lg, gap: spacing.md, zIndex: 10 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
  },
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(18, 20, 18, 0.8)',
    borderWidth: 1,
    borderColor: colors.darkOutlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnIcon: { color: '#FFFFFF', fontSize: 16 },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(18, 20, 18, 0.85)',
    borderWidth: 1,
    borderColor: colors.darkOutlineVariant,
  },
  recDot: { width: 10, height: 10, borderRadius: 5 },
  timerText: { color: '#FFFFFF', fontSize: 14, fontVariant: ['tabular-nums'], fontWeight: '600' },
  scriptBox: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.darkOutlineVariant,
    padding: spacing.md,
    gap: spacing.xs,
  },
  scriptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scriptWpm: { color: colors.darkPrimary, fontSize: 12, fontWeight: '600' },
  scriptToggle: { color: colors.darkOnSurfaceVariant, fontSize: 12, fontWeight: '600' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  shutterOuter: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterRec: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.recording },
  shutterStop: { width: 26, height: 26, borderRadius: 4, backgroundColor: colors.recording },
  saveChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.sm,
    backgroundColor: colors.darkPrimary,
  },
  saveChipText: { color: colors.darkOnPrimary, fontSize: 13, fontWeight: '700' },
});
