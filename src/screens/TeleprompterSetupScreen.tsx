import React from 'react';
import { AppShell } from '../components/AppShell';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { useDesktopPrompter } from '../hooks/useDesktopPrompter';
import { FLOAT_SIZE_LIMITS, FLOAT_SIZE_PRESETS } from '../hooks/useFloatWindowSize';
import type {
  CountdownOption,
  FontWeightOption,
  LineSpacingOption,
  ScreenId,
  Script,
  StudioSettings,
  TextAlignment,
  TextColorOption,
} from '../types/reed';
import { countWords, estimateSeconds, formatDuration } from '../types/reed';

interface TeleprompterSetupScreenProps {
  script: Script | null;
  settings: StudioSettings;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onNavigate: (screen: ScreenId) => void;
  onCreateScript: () => void;
}

const COLOR_SWATCHES: Array<{ id: TextColorOption; label: string; className: string }> = [
  { id: 'white', label: 'White text', className: 'bg-light-surface-container-lowest' },
  { id: 'cream', label: 'Warm cream text', className: 'bg-light-secondary-container' },
  { id: 'amber', label: 'Amber text', className: 'bg-accent' },
];

export function TeleprompterSetupScreen({
  script,
  settings,
  onUpdateSettings,
  onNavigate,
  onCreateScript,
}: TeleprompterSetupScreenProps) {
  const words = script ? countWords(script.body) : 0;
  const est = formatDuration(estimateSeconds(words, settings.wpm));
  const {
    isDesktop,
    isFloatingOpen,
    floatSize,
    setFloatWindowSize,
    floatError,
    clearFloatError,
    toggleFloatingPrompter,
  } = useDesktopPrompter(script, settings, onUpdateSettings);

  return (
    <AppShell
      activeTab="setup"
      onNavigate={onNavigate}
      onQuickCreate={onCreateScript}
    >
      <div className="flex flex-col gap-6">
        <section className="pt-1">
          <h1 className="font-headline text-[24px] lg:text-[32px] leading-[30px] lg:leading-[38px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Teleprompter setup
          </h1>
        </section>

        {/* Active Script Preview Card */}
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-title text-[17px] leading-[24px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                {script ? script.title : 'No script selected'}
              </h2>
              <p className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {script ? `${words} words · ${est} est.` : 'Select or create a script to begin'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('scripts')}
              className="font-label text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0 min-h-[36px]"
            >
              Change
            </button>
          </div>
          {script && (
            <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2 pt-1">
              {script.body || 'Empty draft — add text in the script editor.'}
            </p>
          )}
        </article>

        {/* Two-column settings layout on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Reading Settings */}
          <section className="flex flex-col gap-3">
            <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Reading
            </h2>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 lg:p-5 flex flex-col gap-5">
              {/* Prominent WPM Slider */}
              <label className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between">
                  <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Reading speed
                  </span>
                  <span className="font-mono text-[28px] leading-[32px] tracking-[-0.5px] font-semibold text-light-primary dark:text-dark-primary tabular-nums">
                    {settings.wpm}{' '}
                    <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tracking-normal">
                      WPM
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    60
                  </span>
                  <input
                    type="range"
                    min={60}
                    max={300}
                    step={5}
                    value={settings.wpm}
                    onChange={(e) => onUpdateSettings({ wpm: Number(e.target.value) })}
                    className="reed-slider w-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary"
                  />
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    300
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {[
                    { label: 'Slow', wpm: 100 },
                    { label: 'Normal', wpm: 160 },
                    { label: 'Fast', wpm: 220 },
                  ].map((preset) => {
                    const active = settings.wpm === preset.wpm;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => onUpdateSettings({ wpm: preset.wpm })}
                        className={`py-1.5 rounded-[4px] border font-label text-[12px] font-semibold transition-colors ${
                          active
                            ? 'bg-light-primary border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary'
                            : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                        }`}
                      >
                        {preset.label} · {preset.wpm}
                      </button>
                    );
                  })}
                  <div
                    className={`py-1.5 rounded-[4px] border font-label text-[12px] font-semibold text-center ${
                      settings.wpm !== 100 && settings.wpm !== 160 && settings.wpm !== 220
                        ? 'bg-light-primary border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    Custom
                  </div>
                </div>
              </label>

              {/* Font Size & Weight */}
              <div className="grid grid-cols-2 gap-3.5 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Font size
                  </span>
                  <div className="flex items-center justify-between border border-light-outline-variant dark:border-dark-outline-variant rounded-[4px] px-1.5 py-1 min-h-[42px]">
                    <button
                      type="button"
                      aria-label="Decrease font size"
                      onClick={() => onUpdateSettings({ fontSize: Math.max(20, settings.fontSize - 2) })}
                      className="w-8 h-8 flex items-center justify-center rounded-[4px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high font-label text-[14px] font-semibold"
                    >
                      A-
                    </button>
                    <span className="font-mono text-[14px] tabular-nums">{settings.fontSize}px</span>
                    <button
                      type="button"
                      aria-label="Increase font size"
                      onClick={() => onUpdateSettings({ fontSize: Math.min(48, settings.fontSize + 2) })}
                      className="w-8 h-8 flex items-center justify-center rounded-[4px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high font-label text-[14px] font-semibold"
                    >
                      A+
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="setup-weight"
                    className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Weight
                  </label>
                  <select
                    id="setup-weight"
                    value={settings.fontWeight}
                    onChange={(e) => onUpdateSettings({ fontWeight: Number(e.target.value) as FontWeightOption })}
                    className="w-full min-h-[42px] rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-body text-[14px] py-1.5 px-2.5 focus:border-light-primary focus:outline-none"
                  >
                    <option value={400}>Regular (400)</option>
                    <option value={500}>Medium (500)</option>
                    <option value={600}>Semibold (600)</option>
                  </select>
                </div>
              </div>

              {/* Alignment & Line Spacing */}
              <div className="grid grid-cols-2 gap-3.5 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Alignment
                  </span>
                  <div className="grid grid-cols-3 border border-light-outline-variant dark:border-dark-outline-variant rounded-[4px] overflow-hidden min-h-[42px]">
                    {(['left', 'center', 'right'] as TextAlignment[]).map((align) => (
                      <button
                        key={align}
                        type="button"
                        aria-label={`Align ${align}`}
                        onClick={() => onUpdateSettings({ textAlign: align })}
                        className={`flex items-center justify-center transition-colors ${
                          settings.textAlign === align
                            ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          format_align_{align}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="setup-spacing"
                    className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Line spacing
                  </label>
                  <select
                    id="setup-spacing"
                    value={settings.lineSpacing}
                    onChange={(e) => onUpdateSettings({ lineSpacing: Number(e.target.value) as LineSpacingOption })}
                    className="w-full min-h-[42px] rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-body text-[14px] py-1.5 px-2.5 focus:border-light-primary focus:outline-none"
                  >
                    <option value={1.3}>Compact (1.3x)</option>
                    <option value={1.5}>Balanced (1.5x)</option>
                    <option value={1.8}>Open (1.8x)</option>
                  </select>
                </div>
              </div>

              {/* Text Color & Reading Width */}
              <div className="flex items-center justify-between pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Text color
                </span>
                <div className="flex items-center gap-2.5">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.id}
                      type="button"
                      aria-label={swatch.label}
                      onClick={() => onUpdateSettings({ textColor: swatch.id })}
                      className={`w-7 h-7 rounded-full transition-transform ${swatch.className} ${
                        settings.textColor === swatch.id
                          ? 'ring-2 ring-offset-2 ring-light-primary dark:ring-dark-primary dark:ring-offset-dark-surface-container scale-105'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                    Reading width
                  </span>
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {settings.readingWidth}%
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={100}
                  step={5}
                  value={settings.readingWidth}
                  onChange={(e) => onUpdateSettings({ readingWidth: Number(e.target.value) })}
                  className="reed-slider w-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary"
                />
              </div>
            </div>
          </section>

          {/* Playback & Display */}
          <section className="flex flex-col gap-3">
            <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Playback &amp; Display
            </h2>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 lg:p-5 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Countdown
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {([0, 3, 5, 10] as CountdownOption[]).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onUpdateSettings({ countdown: sec })}
                      className={`min-h-[38px] py-1.5 rounded-[4px] font-mono text-[12px] font-medium transition-colors ${
                        settings.countdown === sec
                          ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                      }`}
                    >
                      {sec === 0 ? 'None' : `${sec}s`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Remember reading position
                </span>
                <ToggleSwitch
                  checked={settings.rememberPosition}
                  onChange={(val) => onUpdateSettings({ rememberPosition: val })}
                  ariaLabel="Remember reading position"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Text mirroring
                </span>
                <ToggleSwitch
                  checked={settings.mirrorText}
                  onChange={(val) => onUpdateSettings({ mirrorText: val })}
                  ariaLabel="Text mirroring"
                />
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                    Background opacity
                  </span>
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {settings.bgTransparency}%
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  step={5}
                  value={settings.bgTransparency}
                  onChange={(e) => onUpdateSettings({ bgTransparency: Number(e.target.value) })}
                  className="reed-slider w-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary"
                />
                {!isDesktop && (
                  <p className="font-body text-[11px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Full see-through glass over your laptop camera requires the native desktop app in desktop/.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2.5 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                    Floating window size
                  </span>
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {floatSize.width} × {floatSize.height}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {FLOAT_SIZE_PRESETS.map((preset) => {
                    const active =
                      Math.abs(floatSize.width - preset.size.width) <= 24 &&
                      Math.abs(floatSize.height - preset.size.height) <= 24;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setFloatWindowSize(preset.size)}
                        className={`min-h-[34px] py-1 rounded-[4px] border font-label text-[12px] font-semibold transition-colors ${
                          active
                            ? 'bg-light-primary border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary'
                            : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <label className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      <span>Width</span>
                      <span>{floatSize.width}px</span>
                    </div>
                    <input
                      type="range"
                      min={FLOAT_SIZE_LIMITS.minWidth}
                      max={FLOAT_SIZE_LIMITS.maxWidth}
                      step={20}
                      value={floatSize.width}
                      onChange={(e) => setFloatWindowSize({ width: Number(e.target.value) })}
                      className="reed-slider w-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      <span>Height</span>
                      <span>{floatSize.height}px</span>
                    </div>
                    <input
                      type="range"
                      min={FLOAT_SIZE_LIMITS.minHeight}
                      max={FLOAT_SIZE_LIMITS.maxHeight}
                      step={20}
                      value={floatSize.height}
                      onChange={(e) => setFloatWindowSize({ height: Number(e.target.value) })}
                      className="reed-slider w-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Positioning
                </span>
                <select
                  aria-label="Script positioning"
                  value={settings.positioning}
                  onChange={(e) => onUpdateSettings({ positioning: e.target.value })}
                  className="rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-[12px] py-1 px-2 focus:outline-none"
                >
                  <option value="Top-center (near lens)">Top-center (near lens)</option>
                  <option value="Upper third">Upper third</option>
                  <option value="Center frame">Center frame</option>
                </select>
              </div>
            </div>
          </section>
        </div>

        {/* Primary Launch CTA + Platform Modes */}
        <section className="flex flex-col gap-2.5 pt-1">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('reading-studio')}
              className="w-full lg:flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">play_arrow</span>
              <span>Start teleprompter</span>
            </button>
            <button
              type="button"
              onClick={() => void toggleFloatingPrompter()}
              className={`min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[4px] border font-label text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isFloatingOpen
                  ? 'border-light-primary bg-light-secondary-container text-light-primary dark:border-dark-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">open_in_new</span>
              <span>{isFloatingOpen ? 'Close floating window' : 'Float over desktop'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('live-translate')}
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">translate</span>
              <span>Live translate</span>
            </button>
            <div className="grid grid-cols-2 gap-2.5 lg:flex lg:gap-3">
              <button
                type="button"
                onClick={() => onNavigate('ios-camera')}
                className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">videocam</span>
                <span>iOS Camera</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('android-floating')}
                className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">picture_in_picture_alt</span>
                <span>Android Overlay</span>
              </button>
            </div>
          </div>

          {floatError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 px-4 py-3 rounded-[8px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
            >
              <p className="font-body text-[13px] leading-[19px]">{floatError}</p>
              <button
                type="button"
                onClick={clearFloatError}
                aria-label="Dismiss message"
                className="shrink-0 text-light-on-surface-variant hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:text-dark-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
