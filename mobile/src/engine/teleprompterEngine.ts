/**
 * Reusable, platform-independent teleprompter scrolling engine.
 *
 * Scroll velocity is derived from the ACTUAL rendered text height measured via
 * onLayout / getBoundingClientRect divided by the WPM-calibrated duration, NOT
 * an arbitrary fixed pixel timer. This guarantees accurate pacing across long
 * scripts, changing font sizes, line spacings, and container widths.
 */

export type EnginePlaybackState =
  | 'idle'
  | 'countdown'
  | 'playing'
  | 'paused'
  | 'completed';

export interface EngineLayoutMetrics {
  /** Total height of the rendered script text block (px / dp). */
  contentHeight: number;
  /** Visible height of the teleprompter viewport (px / dp). */
  viewportHeight: number;
  /** Active word count of the loaded script. */
  wordCount: number;
}

export interface EngineSnapshot {
  state: EnginePlaybackState;
  offsetPx: number;
  maxOffsetPx: number;
  progress: number; // 0.0 – 1.0
  pixelsPerSecond: number;
  durationSec: number;
  elapsedSec: number;
  countdownRemaining: number;
}

export class TeleprompterEngine {
  private state: EnginePlaybackState = 'idle';
  private wpm = 160;
  private countdownSeconds = 3;
  private autoStartAfterCountdown = true;
  private metrics: EngineLayoutMetrics = {
    contentHeight: 0,
    viewportHeight: 0,
    wordCount: 0,
  };
  private offsetPx = 0;
  private elapsedSec = 0;
  private countdownRemaining = 0;

  public configure(params: {
    wpm?: number;
    countdownSeconds?: number;
    autoStartAfterCountdown?: boolean;
  }): void {
    if (typeof params.wpm === 'number') {
      this.wpm = Math.min(300, Math.max(60, params.wpm));
    }
    if (typeof params.countdownSeconds === 'number') {
      this.countdownSeconds = Math.max(0, Math.round(params.countdownSeconds));
    }
    if (typeof params.autoStartAfterCountdown === 'boolean') {
      this.autoStartAfterCountdown = params.autoStartAfterCountdown;
    }
  }

  /**
   * Call whenever rendered text height, viewport height, or font size changes.
   * Preserves normalized reading position so resizing text never jumps abruptly.
   */
  public setLayoutMetrics(next: EngineLayoutMetrics): EngineSnapshot {
    const prevProgress = this.getProgress();
    this.metrics = {
      contentHeight: Math.max(0, next.contentHeight),
      viewportHeight: Math.max(0, next.viewportHeight),
      wordCount: Math.max(0, next.wordCount),
    };
    const maxOffset = this.getMaxOffsetPx();
    this.offsetPx = maxOffset > 0 ? prevProgress * maxOffset : 0;
    return this.getSnapshot();
  }

  public getMaxOffsetPx(): number {
    // Allow trailing text to scroll past the reading line into comfortable completion.
    return Math.max(0, this.metrics.contentHeight - this.metrics.viewportHeight * 0.25);
  }

  /** Expected total speaking duration in seconds based on calibrated WPM. */
  public getDurationSec(): number {
    if (this.metrics.wordCount <= 0) return 0;
    return Math.max(1, (this.metrics.wordCount / this.wpm) * 60);
  }

  /** Layout-aware scroll speed in dp/sec (or px/sec). */
  public getPixelsPerSecond(): number {
    const maxOffset = this.getMaxOffsetPx();
    const duration = this.getDurationSec();
    if (maxOffset <= 0 || duration <= 0) return 0;
    return maxOffset / duration;
  }

  public getProgress(): number {
    const maxOffset = this.getMaxOffsetPx();
    if (maxOffset <= 0) return 0;
    return Math.max(0, Math.min(1, this.offsetPx / maxOffset));
  }

  public start(): EngineSnapshot {
    if (this.state === 'completed') {
      this.restart();
    }
    if (this.state === 'idle' && this.offsetPx === 0 && this.countdownSeconds > 0) {
      this.state = 'countdown';
      this.countdownRemaining = this.countdownSeconds;
    } else {
      this.state = 'playing';
      this.countdownRemaining = 0;
    }
    return this.getSnapshot();
  }

  public pause(): EngineSnapshot {
    if (this.state === 'playing' || this.state === 'countdown') {
      this.state = 'paused';
    }
    return this.getSnapshot();
  }

  public resume(): EngineSnapshot {
    if (this.state === 'paused' || this.state === 'idle') {
      this.state = 'playing';
    }
    return this.getSnapshot();
  }

  public togglePlayPause(): EngineSnapshot {
    return this.state === 'playing' ? this.pause() : this.start();
  }

  public restart(): EngineSnapshot {
    this.offsetPx = 0;
    this.elapsedSec = 0;
    this.countdownRemaining = 0;
    this.state = 'idle';
    return this.getSnapshot();
  }

  public seekToProgress(progress: number): EngineSnapshot {
    const clamped = Math.max(0, Math.min(1, progress));
    this.offsetPx = clamped * this.getMaxOffsetPx();
    this.elapsedSec = clamped * this.getDurationSec();
    if (clamped < 1 && this.state === 'completed') {
      this.state = 'paused';
    }
    return this.getSnapshot();
  }

  /**
   * Advances simulation by elapsed frame time (seconds). Safe for rAF,
   * Choreographer (Android), CADisplayLink (iOS), or Reanimated frame callbacks.
   */
  public tick(deltaSec: number): EngineSnapshot {
    const safeDelta = Math.max(0, Math.min(deltaSec, 0.25)); // clamp background spikes

    if (this.state === 'countdown') {
      this.countdownRemaining = Math.max(0, this.countdownRemaining - safeDelta);
      if (this.countdownRemaining <= 0) {
        this.state = this.autoStartAfterCountdown ? 'playing' : 'idle';
      }
      return this.getSnapshot();
    }

    if (this.state !== 'playing') {
      return this.getSnapshot();
    }

    const maxOffset = this.getMaxOffsetPx();
    const pps = this.getPixelsPerSecond();
    this.elapsedSec += safeDelta;

    if (maxOffset <= 0 || pps <= 0) {
      this.state = 'completed';
      return this.getSnapshot();
    }

    this.offsetPx = Math.min(maxOffset, this.offsetPx + pps * safeDelta);
    if (this.offsetPx >= maxOffset) {
      this.state = 'completed';
    }
    return this.getSnapshot();
  }

  public getSnapshot(): EngineSnapshot {
    return {
      state: this.state,
      offsetPx: this.offsetPx,
      maxOffsetPx: this.getMaxOffsetPx(),
      progress: this.getProgress(),
      pixelsPerSecond: this.getPixelsPerSecond(),
      durationSec: this.getDurationSec(),
      elapsedSec: this.elapsedSec,
      countdownRemaining: Math.ceil(this.countdownRemaining),
    };
  }
}
