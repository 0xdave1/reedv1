import { useCallback, useEffect, useState } from 'react';
import type { ReedFloatSize } from '../types/desktop';

export const FLOAT_SIZE_LIMITS = {
  minWidth: 320,
  maxWidth: 1080,
  minHeight: 160,
  maxHeight: 620,
} as const;

export const FLOAT_SIZE_PRESETS: Array<{ id: 'compact' | 'standard' | 'wide'; label: string; short: string; size: ReedFloatSize }> = [
  { id: 'compact', label: 'Compact', short: 'S', size: { width: 420, height: 220 } },
  { id: 'standard', label: 'Standard', short: 'M', size: { width: 580, height: 300 } },
  { id: 'wide', label: 'Wide', short: 'L', size: { width: 760, height: 380 } },
];

export const DEFAULT_FLOAT_SIZE: ReedFloatSize = { width: 580, height: 300 };

const STORAGE_KEY = 'reed_float_size_v1';

export function clampFloatSize(size: Partial<ReedFloatSize>): ReedFloatSize {
  const width = Number.isFinite(Number(size.width))
    ? Math.round(Number(size.width))
    : DEFAULT_FLOAT_SIZE.width;
  const height = Number.isFinite(Number(size.height))
    ? Math.round(Number(size.height))
    : DEFAULT_FLOAT_SIZE.height;
  return {
    width: Math.min(FLOAT_SIZE_LIMITS.maxWidth, Math.max(FLOAT_SIZE_LIMITS.minWidth, width)),
    height: Math.min(FLOAT_SIZE_LIMITS.maxHeight, Math.max(FLOAT_SIZE_LIMITS.minHeight, height)),
  };
}

function readSavedSize(): ReedFloatSize {
  if (typeof window === 'undefined') return DEFAULT_FLOAT_SIZE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FLOAT_SIZE;
    return clampFloatSize(JSON.parse(raw) as Partial<ReedFloatSize>);
  } catch {
    return DEFAULT_FLOAT_SIZE;
  }
}

let sharedFloatSize: ReedFloatSize = readSavedSize();
const listeners = new Set<(size: ReedFloatSize) => void>();

export function setSharedFloatSize(next: Partial<ReedFloatSize>): ReedFloatSize {
  const clamped = clampFloatSize({
    width: next.width ?? sharedFloatSize.width,
    height: next.height ?? sharedFloatSize.height,
  });
  if (clamped.width === sharedFloatSize.width && clamped.height === sharedFloatSize.height) {
    return sharedFloatSize;
  }
  sharedFloatSize = clamped;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clamped));
  } catch {
    // ignore storage errors
  }
  listeners.forEach((fn) => fn(clamped));
  return clamped;
}

export function useFloatWindowSize() {
  const [floatSize, setFloatSizeState] = useState<ReedFloatSize>(() => sharedFloatSize);

  useEffect(() => {
    const listener = (next: ReedFloatSize) => setFloatSizeState(next);
    listeners.add(listener);
    setFloatSizeState(sharedFloatSize);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const updateFloatSize = useCallback((patch: Partial<ReedFloatSize>) => {
    return setSharedFloatSize(patch);
  }, []);

  return { floatSize, updateFloatSize };
}
