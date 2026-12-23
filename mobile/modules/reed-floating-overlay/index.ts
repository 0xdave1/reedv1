import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

export interface FloatingOverlayConfig {
  title: string;
  content: string;
  wpm: number;
  fontSizeSp: number;
  lineSpacingMultiplier: number;
  textColorHex: string;
  backgroundOpacity: number; // 0.25 – 0.95
  mirrorText: boolean;
  widthDp: number;
  heightDp: number;
}

interface NativeReedFloatingOverlayModule {
  hasOverlayPermission(): boolean;
  requestOverlayPermission(): Promise<boolean>;
  isOverlayRunning(): boolean;
  startOverlay(config: FloatingOverlayConfig): Promise<void>;
  updateOverlayConfig(config: Partial<FloatingOverlayConfig>): Promise<void>;
  setOverlayPlaying(playing: boolean): Promise<void>;
  restartOverlay(): Promise<void>;
  stopOverlay(): Promise<void>;
}

const nativeModule =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<NativeReedFloatingOverlayModule>('ReedFloatingOverlay')
    : null;

export function isFloatingOverlaySupported(): boolean {
  return Platform.OS === 'android' && nativeModule !== null;
}

export function hasOverlayPermission(): boolean {
  if (!nativeModule) return false;
  return nativeModule.hasOverlayPermission();
}

export async function requestOverlayPermission(): Promise<boolean> {
  if (!nativeModule) return false;
  return nativeModule.requestOverlayPermission();
}

export function isOverlayRunning(): boolean {
  if (!nativeModule) return false;
  return nativeModule.isOverlayRunning();
}

export async function startOverlay(config: FloatingOverlayConfig): Promise<void> {
  if (!nativeModule) {
    throw new Error('System-wide floating overlay is only available on Android dev builds.');
  }
  return nativeModule.startOverlay(config);
}

export async function updateOverlayConfig(config: Partial<FloatingOverlayConfig>): Promise<void> {
  if (!nativeModule) return;
  return nativeModule.updateOverlayConfig(config);
}

export async function setOverlayPlaying(playing: boolean): Promise<void> {
  if (!nativeModule) return;
  return nativeModule.setOverlayPlaying(playing);
}

export async function restartOverlay(): Promise<void> {
  if (!nativeModule) return;
  return nativeModule.restartOverlay();
}

export async function stopOverlay(): Promise<void> {
  if (!nativeModule) return;
  return nativeModule.stopOverlay();
}
