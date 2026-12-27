import type { StudioSettings } from './reed';

export interface ReedFloatSize {
  width: number;
  height: number;
}

export interface ReedPrompterPayload {
  title: string;
  body: string;
  windowSize?: ReedFloatSize;
  settings: Pick<
    StudioSettings,
    | 'wpm'
    | 'fontSize'
    | 'fontFamily'
    | 'fontWeight'
    | 'textAlign'
    | 'lineSpacing'
    | 'textColor'
    | 'bgTransparency'
    | 'mirrorText'
    | 'countdown'
    | 'readingWidth'
  >;
}

export interface ReedDesktopState {
  prompterOpen: boolean;
  alwaysOnTop: boolean;
  clickThrough: boolean;
  platform: 'win32' | 'darwin' | 'linux' | string;
}

export interface ReedDesktopAPI {
  isDesktop: boolean;
  platform: 'win32' | 'darwin' | 'linux' | string;
  getState: () => Promise<ReedDesktopState>;
  openPrompter: (payload: ReedPrompterPayload) => Promise<ReedDesktopState>;
  closePrompter: () => Promise<ReedDesktopState>;
  syncPrompter: (payload: ReedPrompterPayload) => void;
  setPrompterSize: (size: ReedFloatSize) => void;
  toggleAlwaysOnTop: () => Promise<boolean>;
  toggleClickThrough: () => Promise<boolean>;
  onStateChange: (listener: (state: ReedDesktopState) => void) => () => void;
  onPrompterSettingsChange: (
    listener: (patch: Partial<StudioSettings>) => void
  ) => () => void;
  onPrompterSizeChange: (listener: (size: ReedFloatSize) => void) => () => void;
}

declare global {
  interface Window {
    reedDesktop?: ReedDesktopAPI;
  }
}

export {};
