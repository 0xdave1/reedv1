import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import {
  hasOverlayPermission,
  requestOverlayPermission,
  startOverlay,
} from './modules/reed-floating-overlay';
import { CameraRecordingScreen } from './src/screens/CameraRecordingScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ReadingScreen } from './src/screens/ReadingScreen';
import {
  ScriptEditorScreen,
  ScriptLibraryScreen,
} from './src/screens/ScriptStudioScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ReedProScreen } from './src/screens/ReedProScreen';
import { TeleprompterSettingsScreen } from './src/screens/TeleprompterSettingsScreen';
import { useReedStore } from './src/store/useReedStore';
import { colors } from './src/theme/tokens';
import type { RootRoute } from './src/types/models';

export default function App() {
  const store = useReedStore();
  const [route, setRoute] = useState<RootRoute>('home');
  const [editorBack, setEditorBack] = useState<RootRoute>('scripts');

  useEffect(() => {
    void store.hydrate();
  }, []);

  useEffect(() => {
    if (store.isHydrated && !store.settings.hasCompletedOnboarding) {
      setRoute('onboarding');
    }
  }, [store.isHydrated, store.settings.hasCompletedOnboarding]);

  const activeScript =
    store.scripts.find((s) => s.id === store.activeScriptId) ?? store.scripts[0] ?? null;

  async function handleLaunchAndroidOverlay() {
    if (Platform.OS !== 'android') return;
    if (!activeScript) {
      Alert.alert('Select a script', 'Create or select a script before launching the overlay.');
      return;
    }
    if (!hasOverlayPermission()) {
      await requestOverlayPermission();
      return;
    }
    try {
      await startOverlay({
        title: activeScript.title,
        content: activeScript.content,
        wpm: store.settings.wpm,
        fontSizeSp: Math.max(16, store.settings.fontSize - 8),
        lineSpacingMultiplier: store.settings.lineSpacing,
        textColorHex: store.settings.textColor,
        backgroundOpacity: store.settings.backgroundOpacity,
        mirrorText: store.settings.mirrorText,
        widthDp: store.settings.defaultOverlayWidthDp,
        heightDp: store.settings.defaultOverlayHeightDp,
      });
    } catch (err) {
      Alert.alert('Overlay error', err instanceof Error ? err.message : 'Unable to start overlay.');
    }
  }

  if (!store.isHydrated) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isDark = route === 'reading' || route === 'camera';

  return (
    <GestureHandlerRootView style={styles.flex}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {route === 'onboarding' && (
        <OnboardingScreen
          onComplete={async () => {
            await store.updateSettings({ hasCompletedOnboarding: true });
            setRoute('home');
          }}
        />
      )}

      {route === 'home' && (
        <HomeScreen
          scripts={store.scripts}
          wpm={store.settings.wpm}
          onNavigate={setRoute}
          onCreateScript={async () => {
            await store.createScript();
            setEditorBack('home');
            setRoute('editor');
          }}
          onOpenScript={(id) => {
            store.setActiveScriptId(id);
            setRoute('teleprompter-settings');
          }}
          onQuickRecord={() => setRoute('camera')}
        />
      )}

      {route === 'scripts' && (
        <ScriptLibraryScreen
          scripts={store.scripts}
          wpm={store.settings.wpm}
          onNavigate={setRoute}
          onCreate={async () => {
            await store.createScript();
            setEditorBack('scripts');
            setRoute('editor');
          }}
          onSelectForEdit={(id) => {
            store.setActiveScriptId(id);
            setEditorBack('scripts');
            setRoute('editor');
          }}
          onSelectForStudio={(id) => {
            store.setActiveScriptId(id);
            setRoute('teleprompter-settings');
          }}
          onDuplicate={(id) => void store.duplicateScript(id)}
          onDelete={(id) => void store.deleteScript(id)}
        />
      )}

      {route === 'editor' && activeScript && (
        <ScriptEditorScreen
          script={activeScript}
          wpm={store.settings.wpm}
          onSave={store.saveScript}
          onBack={() => setRoute(editorBack)}
          onPrepareStudio={() => setRoute('teleprompter-settings')}
        />
      )}

      {route === 'teleprompter-settings' && (
        <TeleprompterSettingsScreen
          script={activeScript}
          settings={store.settings}
          onUpdateSettings={store.updateSettings}
          onNavigate={setRoute}
          onLaunchAndroidOverlay={() => void handleLaunchAndroidOverlay()}
        />
      )}

      {route === 'reading' && (
        <ReadingScreen
          script={activeScript}
          settings={store.settings}
          onUpdateSettings={store.updateSettings}
          onPersistPosition={store.setScriptPosition}
          onClose={() => setRoute('teleprompter-settings')}
        />
      )}

      {route === 'camera' && (
        <CameraRecordingScreen
          script={activeScript}
          settings={store.settings}
          onUpdateSettings={store.updateSettings}
          onLaunchAndroidOverlay={() => void handleLaunchAndroidOverlay()}
          onRecordingComplete={store.setLastTake}
          onClose={() => setRoute('home')}
        />
      )}

      {route === 'pro' && (
        <ReedProScreen onClose={() => setRoute('settings')} />
      )}

      {route === 'settings' && (
        <SettingsScreen
          settings={store.settings}
          onUpdateSettings={store.updateSettings}
          onNavigate={setRoute}
        />
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
