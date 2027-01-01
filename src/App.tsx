/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import { useReedStore } from './store/useReedStore';
import type { ScreenId } from './types/reed';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ScriptsLibraryScreen } from './screens/ScriptsLibraryScreen';
import { ScriptEditorScreen } from './screens/ScriptEditorScreen';
import { TeleprompterSetupScreen } from './screens/TeleprompterSetupScreen';
import { ReadingStudioScreen } from './screens/ReadingStudioScreen';
import { AndroidFloatingScreen } from './screens/AndroidFloatingScreen';
import { IOSCameraStudioScreen } from './screens/IOSCameraStudioScreen';
import { RecordingReviewScreen } from './screens/RecordingReviewScreen';
import { LiveTranslationScreen } from './screens/LiveTranslationScreen';
import { ReedProScreen } from './screens/ReedProScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const store = useReedStore();
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [editorBackTarget, setEditorBackTarget] = useState<ScreenId>('scripts');

  const navigate = useCallback((next: ScreenId) => {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }, []);

  const handleCreateScript = useCallback(() => {
    store.createScript();
    setEditorBackTarget(screen === 'home' ? 'home' : 'scripts');
    navigate('editor');
  }, [store, screen, navigate]);

  const handleEditScript = useCallback(
    (id: string) => {
      store.setActiveScriptId(id);
      setEditorBackTarget(screen === 'home' ? 'home' : 'scripts');
      navigate('editor');
    },
    [store, screen, navigate]
  );

  const handleOpenStudio = useCallback(
    (id: string) => {
      store.setActiveScriptId(id);
      navigate('setup');
    },
    [store, navigate]
  );

  const handleSplashFinish = useCallback(() => {
    navigate(store.hasOnboarded ? 'home' : 'onboarding');
  }, [store.hasOnboarded, navigate]);

  const handleOnboardingComplete = useCallback(() => {
    store.setHasOnboarded(true);
    navigate('home');
  }, [store, navigate]);

  const handleSaveTranslationAsScript = useCallback(
    (title: string, body: string) => {
      const created = store.createScript();
      store.saveScript(created.id, title, body);
      setEditorBackTarget('scripts');
      navigate('editor');
    },
    [store, navigate]
  );

  let content: React.ReactNode;
  switch (screen) {
    case 'splash':
      content = <SplashScreen onFinish={handleSplashFinish} />;
      break;

    case 'onboarding':
      content = <OnboardingScreen onComplete={handleOnboardingComplete} />;
      break;

    case 'home':
      content = (
        <HomeScreen
          scripts={store.scripts}
          wpm={store.settings.wpm}
          onNavigate={navigate}
          onCreateScript={handleCreateScript}
          onEditScript={handleEditScript}
          onOpenStudio={handleOpenStudio}
          onDuplicateScript={store.duplicateScript}
          onDeleteScript={store.deleteScript}
        />
      );
      break;

    case 'scripts':
      content = (
        <ScriptsLibraryScreen
          scripts={store.scripts}
          wpm={store.settings.wpm}
          onNavigate={navigate}
          onCreateScript={handleCreateScript}
          onEditScript={handleEditScript}
          onOpenStudio={handleOpenStudio}
          onDuplicateScript={store.duplicateScript}
          onDeleteScript={store.deleteScript}
        />
      );
      break;

    case 'editor': {
      const target = store.activeScript ??
        store.scripts[0] ?? {
          id: 'draft-new',
          title: 'Untitled script',
          body: '',
          updatedAtLabel: 'Just now',
          updatedAtTs: Date.now(),
          isRecent: true,
          lastProgress: 0,
        };
      content = (
        <ScriptEditorScreen
          script={target}
          wpm={store.settings.wpm}
          onSave={store.saveScript}
          onBack={() => navigate(editorBackTarget)}
          onNavigate={navigate}
        />
      );
      break;
    }

    case 'setup':
      content = (
        <TeleprompterSetupScreen
          script={store.activeScript}
          settings={store.settings}
          onUpdateSettings={store.updateSettings}
          onNavigate={navigate}
          onCreateScript={handleCreateScript}
        />
      );
      break;

    case 'reading-studio':
      content = (
        <ReadingStudioScreen
          script={store.activeScript}
          settings={store.settings}
          onUpdateSettings={store.updateSettings}
          onUpdateProgress={store.updateScriptProgress}
          onNavigate={navigate}
          onCreateScript={handleCreateScript}
        />
      );
      break;

    case 'android-floating':
      content = (
        <AndroidFloatingScreen
          script={store.activeScript}
          settings={store.settings}
          onUpdateSettings={store.updateSettings}
          onNavigate={navigate}
          onCreateScript={handleCreateScript}
        />
      );
      break;

    case 'ios-camera':
      content = (
        <IOSCameraStudioScreen
          script={store.activeScript}
          settings={store.settings}
          onSaveTake={store.recordTake}
          onNavigate={navigate}
          onCreateScript={handleCreateScript}
        />
      );
      break;

    case 'recording-review':
      content = (
        <RecordingReviewScreen
          take={store.lastTake}
          script={store.activeScript}
          onNavigate={navigate}
          onDeleteTake={store.clearLastTake}
        />
      );
      break;

    case 'live-translate':
      content = (
        <LiveTranslationScreen
          script={store.activeScript}
          onNavigate={navigate}
          onCreateScript={handleCreateScript}
          onSaveTranslationAsScript={handleSaveTranslationAsScript}
        />
      );
      break;

    case 'pro':
      content = (
        <ReedProScreen
          onNavigate={navigate}
          onCreateScript={handleCreateScript}
        />
      );
      break;

    case 'settings':
      content = (
        <SettingsScreen
          settings={store.settings}
          onUpdateSettings={store.updateSettings}
          onNavigate={navigate}
          onCreateScript={handleCreateScript}
          onResetSettings={store.resetSettings}
          syncStatus={store.syncStatus}
          syncError={store.syncError}
          quotaUrl={store.quotaUrl}
        />
      );
      break;
  }

  return (
    <>
      {content}
      <OfflineIndicator />
    </>
  );
}
