import React from 'react';
import { Platform, type ViewProps } from 'react-native';
import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';

export type CameraLensPosition = 'front' | 'back';

export interface CameraRecordingFinishedEvent {
  uri: string;
  durationSec: number;
}

export interface CameraErrorEvent {
  message: string;
}

export interface ReedCameraPreviewProps extends ViewProps {
  lens?: CameraLensPosition;
  isRecording?: boolean;
  onRecordingFinished?: (event: { nativeEvent: CameraRecordingFinishedEvent }) => void;
  onCameraError?: (event: { nativeEvent: CameraErrorEvent }) => void;
}

export interface CameraPermissionsStatus {
  camera: 'granted' | 'denied' | 'undetermined';
  microphone: 'granted' | 'denied' | 'undetermined';
}

interface NativeReedIosCameraModule {
  getPermissionsAsync(): Promise<CameraPermissionsStatus>;
  requestPermissionsAsync(): Promise<CameraPermissionsStatus>;
  saveVideoToPhotosAsync(uri: string): Promise<boolean>;
}

const nativeModule =
  Platform.OS === 'ios'
    ? requireOptionalNativeModule<NativeReedIosCameraModule>('ReedIosCamera')
    : null;

const NativeCameraView =
  Platform.OS === 'ios'
    ? requireNativeViewManager<ReedCameraPreviewProps>('ReedIosCamera')
    : null;

export function isIosCameraModuleAvailable(): boolean {
  return Platform.OS === 'ios' && nativeModule !== null && NativeCameraView !== null;
}

export async function getCameraPermissionsAsync(): Promise<CameraPermissionsStatus> {
  if (!nativeModule) {
    return { camera: 'undetermined', microphone: 'undetermined' };
  }
  return nativeModule.getPermissionsAsync();
}

export async function requestCameraPermissionsAsync(): Promise<CameraPermissionsStatus> {
  if (!nativeModule) {
    return { camera: 'denied', microphone: 'denied' };
  }
  return nativeModule.requestPermissionsAsync();
}

export async function saveVideoToPhotosAsync(uri: string): Promise<boolean> {
  if (!nativeModule) {
    throw new Error('ReedIosCamera native module is only available on iOS dev builds.');
  }
  return nativeModule.saveVideoToPhotosAsync(uri);
}

export function ReedCameraPreview(props: ReedCameraPreviewProps): React.ReactElement | null {
  if (!NativeCameraView) return null;
  return React.createElement(NativeCameraView, props);
}
