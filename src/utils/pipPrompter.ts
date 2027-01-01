import type { Script, StudioSettings } from '../types/reed';
import type { ReedFloatSize } from '../types/desktop';
import { FLOAT_SIZE_PRESETS, clampFloatSize } from '../hooks/useFloatWindowSize';

const TEXT_COLORS: Record<StudioSettings['textColor'], string> = {
  white: '#F7F6F0',
  cream: '#E8E3D5',
  amber: '#E3C073',
};

const STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg-alpha: 0.85;
  }
  html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #101714;
    color: #F7F6F0;
    font-family: "Plus Jakarta Sans", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    user-select: none;
  }
  .shell {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    position: relative;
    background: rgba(16, 23, 20, var(--bg-alpha));
  }
  .toolbar {
    height: 40px;
    padding: 0 8px 0 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border-bottom: 1px solid rgba(247, 246, 240, 0.12);
    background: rgba(20, 29, 24, calc(0.28 + var(--bg-alpha) * 0.72));
    flex-shrink: 0;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #C49A45;
    flex-shrink: 0;
  }
  .title {
    font-size: 12px;
    font-weight: 600;
    color: rgba(249, 250, 246, 0.88);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
  }
  .divider {
    width: 1px;
    height: 16px;
    background: rgba(249, 250, 246, 0.14);
    margin: 0 2px;
  }
  button {
    appearance: none;
    border: 1px solid rgba(249, 250, 246, 0.18);
    background: rgba(249, 250, 246, 0.06);
    color: #F7F6F0;
    border-radius: 5px;
    height: 25px;
    min-width: 24px;
    padding: 0 6px;
    font-size: 11px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  button:hover { background: rgba(247, 246, 240, 0.16); }
  button.primary {
    background: #A8D4C2;
    color: #073B2C;
    border-color: #A8D4C2;
    padding: 0 8px;
  }
  button.active {
    border-color: #A8D4C2;
    color: #A8D4C2;
    background: rgba(168, 212, 194, 0.14);
  }
  .viewport {
    position: relative;
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 0 22px;
    cursor: pointer;
    scrollbar-width: none;
  }
  .viewport::-webkit-scrollbar { display: none; }
  .guide {
    position: fixed;
    top: 34%;
    left: 10px;
    right: 10px;
    height: 52px;
    border-top: 1px solid rgba(165, 208, 185, 0.28);
    border-bottom: 1px solid rgba(165, 208, 185, 0.28);
    background: rgba(165, 208, 185, 0.06);
    border-radius: 4px;
    pointer-events: none;
    z-index: 2;
  }
  .script-wrap {
    margin: 0 auto;
    padding-top: 26vh;
    padding-bottom: 72vh;
    transform-origin: center top;
  }
  .script-text {
    white-space: pre-wrap;
    word-break: break-word;
  }
  .empty {
    font-size: 15px;
    color: rgba(249, 250, 246, 0.6);
    text-align: center;
    padding-top: 12vh;
  }
  .countdown {
    position: fixed;
    inset: 40px 0 38px 0;
    display: none;
    align-items: center;
    justify-content: center;
    font-size: 72px;
    font-weight: 700;
    color: #A8D4C2;
    background: rgba(18, 20, 18, 0.72);
    pointer-events: none;
    z-index: 5;
    font-variant-numeric: tabular-nums;
  }
  .countdown.visible { display: flex; }
  .footer {
    height: 38px;
    padding: 0 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-top: 1px solid rgba(249, 250, 246, 0.12);
    background: rgba(23, 26, 23, calc(0.28 + var(--bg-alpha) * 0.72));
    font-size: 11px;
    color: rgba(249, 250, 246, 0.85);
    flex-shrink: 0;
    flex-wrap: nowrap;
  }
  .group {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .mono {
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .slider-label {
    min-width: 56px;
  }
  .opacity-label {
    min-width: 50px;
    text-align: right;
  }
  input[type="range"] {
    width: 78px;
    accent-color: #A8D4C2;
    cursor: pointer;
  }
  .bg-checker {
    position: absolute;
    inset: 40px 0 38px 0;
    background-image:
      linear-gradient(45deg, rgba(255,255,255,0.035) 25%, transparent 25%),
      linear-gradient(-45deg, rgba(255,255,255,0.035) 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.035) 75%),
      linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.035) 75%);
    background-size: 18px 18px;
    background-position: 0 0, 0 9px, 9px -9px, -9px 0;
    pointer-events: none;
    z-index: 0;
  }
  .viewport { z-index: 1; }
  .note {
    font-size: 10px;
    color: rgba(249, 250, 246, 0.55);
    white-space: nowrap;
  }
  @media (max-width: 480px) {
    .title { display: none; }
    .note { display: none; }
    input[type="range"] { width: 58px; }
  }
`;

export interface PipController {
  win: Window;
  update: (script: Script | null, settings: StudioSettings) => void;
  resize: (size: ReedFloatSize) => void;
  close: () => void;
}

export function mountDocumentPipPrompter(
  pipWin: Window,
  initialScript: Script | null,
  initialSettings: StudioSettings,
  initialSize: ReedFloatSize,
  onSettingsChange?: (patch: Partial<StudioSettings>) => void,
  onSizeChange?: (size: ReedFloatSize) => void,
  onClose?: () => void
): PipController {
  const doc = pipWin.document;
  doc.title = 'REED — Floating Prompter';

  const styleEl = doc.createElement('style');
  styleEl.textContent = STYLES;
  doc.head.appendChild(styleEl);

  const shell = doc.createElement('div');
  shell.className = 'shell';

  // Toolbar
  const toolbar = doc.createElement('div');
  toolbar.className = 'toolbar';

  const brand = doc.createElement('div');
  brand.className = 'brand';
  const dot = doc.createElement('span');
  dot.className = 'dot';
  const titleEl = doc.createElement('span');
  titleEl.className = 'title';
  brand.appendChild(dot);
  brand.appendChild(titleEl);

  const controls = doc.createElement('div');
  controls.className = 'controls';

  const makeBtn = (label: string, title: string, cls?: string) => {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.title = title;
    if (cls) btn.className = cls;
    return btn;
  };

  const makeDivider = () => {
    const d = doc.createElement('span');
    d.className = 'divider';
    d.setAttribute('aria-hidden', 'true');
    return d;
  };

  const playBtn = makeBtn('Play', 'Play / Pause (Space)', 'primary');
  const restartBtn = makeBtn('↺', 'Restart (R)');
  const fontDownBtn = makeBtn('A-', 'Smaller text');
  const fontUpBtn = makeBtn('A+', 'Larger text');
  const mirrorBtn = makeBtn('M', 'Mirror text (M)');
  const closeBtn = makeBtn('×', 'Close floating window');

  const sizeButtons = FLOAT_SIZE_PRESETS.map((preset) => {
    const btn = makeBtn(preset.short, `${preset.label} (${preset.size.width}×${preset.size.height})`);
    btn.dataset.preset = preset.id;
    return { preset, btn };
  });

  controls.appendChild(playBtn);
  controls.appendChild(restartBtn);
  controls.appendChild(makeDivider());
  sizeButtons.forEach(({ btn }) => controls.appendChild(btn));
  controls.appendChild(makeDivider());
  controls.appendChild(fontDownBtn);
  controls.appendChild(fontUpBtn);
  controls.appendChild(mirrorBtn);
  controls.appendChild(closeBtn);

  toolbar.appendChild(brand);
  toolbar.appendChild(controls);

  // Subtle transparency reference grid visible as background opacity lowers
  const checker = doc.createElement('div');
  checker.className = 'bg-checker';
  checker.setAttribute('aria-hidden', 'true');

  // Viewport
  const viewport = doc.createElement('div');
  viewport.className = 'viewport';
  const scriptWrap = doc.createElement('div');
  scriptWrap.className = 'script-wrap';
  const scriptText = doc.createElement('div');
  scriptText.className = 'script-text';
  scriptWrap.appendChild(scriptText);
  viewport.appendChild(scriptWrap);

  const guide = doc.createElement('div');
  guide.className = 'guide';

  const countdownEl = doc.createElement('div');
  countdownEl.className = 'countdown';

  // Footer
  const footer = doc.createElement('div');
  footer.className = 'footer';

  const wpmGroup = doc.createElement('div');
  wpmGroup.className = 'group';
  const wpmLabel = doc.createElement('span');
  wpmLabel.className = 'mono slider-label';
  const wpmSlider = doc.createElement('input');
  wpmSlider.type = 'range';
  wpmSlider.min = '60';
  wpmSlider.max = '300';
  wpmSlider.step = '5';
  wpmSlider.setAttribute('aria-label', 'Reading speed WPM');
  wpmGroup.appendChild(wpmLabel);
  wpmGroup.appendChild(wpmSlider);

  const opacityGroup = doc.createElement('div');
  opacityGroup.className = 'group';
  const opacityLabel = doc.createElement('span');
  opacityLabel.className = 'mono opacity-label';
  const opacitySlider = doc.createElement('input');
  opacitySlider.type = 'range';
  opacitySlider.min = '15';
  opacitySlider.max = '100';
  opacitySlider.step = '5';
  opacitySlider.setAttribute('aria-label', 'Background opacity');
  opacitySlider.title = 'Adjust background opacity (full see-through desktop glass requires the native /desktop/ app)';
  opacityGroup.appendChild(opacityLabel);
  opacityGroup.appendChild(opacitySlider);

  footer.appendChild(wpmGroup);
  footer.appendChild(opacityGroup);

  shell.appendChild(toolbar);
  shell.appendChild(checker);
  shell.appendChild(viewport);
  shell.appendChild(guide);
  shell.appendChild(countdownEl);
  shell.appendChild(footer);
  doc.body.appendChild(shell);

  let currentScript = initialScript;
  let currentSettings = { ...initialSettings };
  let currentSize = clampFloatSize(initialSize);
  let playing = false;
  let rafId: number | null = null;
  let lastTs = 0;
  let countdownTimer: number | null = null;
  let resizeTimer: number | null = null;
  let closed = false;

  const countWords = (text: string) => {
    const t = text.trim();
    return t ? t.split(/\s+/).length : 0;
  };

  const applySizeHighlight = () => {
    sizeButtons.forEach(({ preset, btn }) => {
      const match =
        Math.abs(currentSize.width - preset.size.width) <= 24 &&
        Math.abs(currentSize.height - preset.size.height) <= 24;
      btn.classList.toggle('active', match);
    });
  };

  const applyOpacity = () => {
    const clamped = Math.min(100, Math.max(15, currentSettings.bgTransparency));
    const alpha = clamped / 100;
    doc.documentElement.style.setProperty('--bg-alpha', alpha.toFixed(2));
    opacitySlider.value = String(clamped);
    opacityLabel.textContent = `Bg ${clamped}%`;
    // Dim the reading backing subtly to preview transparency clearly inside browser PiP
    shell.style.background = `rgba(16, 23, 20, ${alpha.toFixed(2)})`;
    checker.style.opacity = clamped < 95 ? '1' : '0';
  };

  const applyVisuals = () => {
    titleEl.textContent = currentScript?.title || 'Untitled script';
    const body = currentScript?.body || '';
    if (body.trim().length > 0) {
      scriptText.className = 'script-text';
      scriptText.textContent = body;
    } else {
      scriptText.className = 'empty';
      scriptText.textContent = 'Select or write a script in REED to start reading.';
    }

    scriptWrap.style.maxWidth = `${Math.max(60, Math.min(100, currentSettings.readingWidth))}%`;
    scriptWrap.style.transform = currentSettings.mirrorText ? 'scaleX(-1)' : 'none';
    scriptText.style.fontFamily = `"${currentSettings.fontFamily}", system-ui, sans-serif`;
    scriptText.style.fontSize = `${currentSettings.fontSize}px`;
    scriptText.style.fontWeight = String(currentSettings.fontWeight);
    scriptText.style.textAlign = currentSettings.textAlign;
    scriptText.style.lineHeight = String(currentSettings.lineSpacing);
    scriptText.style.color = TEXT_COLORS[currentSettings.textColor] || TEXT_COLORS.white;

    wpmSlider.value = String(currentSettings.wpm);
    wpmLabel.textContent = `${currentSettings.wpm} WPM`;
    mirrorBtn.classList.toggle('active', currentSettings.mirrorText);
    playBtn.textContent = playing ? 'Pause' : 'Play';
    applyOpacity();
    applySizeHighlight();
  };

  const applyWindowResize = (size: ReedFloatSize) => {
    const clamped = clampFloatSize(size);
    currentSize = clamped;
    try {
      pipWin.resizeTo(clamped.width, clamped.height);
    } catch {
      // Some window managers restrict programmatic resize on PiP windows.
    }
    applySizeHighlight();
  };

  const stopCountdown = () => {
    if (countdownTimer !== null) {
      pipWin.clearInterval(countdownTimer);
      countdownTimer = null;
    }
    countdownEl.classList.remove('visible');
    countdownEl.textContent = '';
  };

  const stopLoop = () => {
    if (rafId !== null) {
      pipWin.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;
  };

  const step = (ts: number) => {
    if (!playing || closed) {
      stopLoop();
      return;
    }
    if (lastTs === 0) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;

    const words = Math.max(1, countWords(currentScript?.body || ''));
    const totalSec = (words / currentSettings.wpm) * 60;
    const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    const contentHeight = Math.max(scriptText.scrollHeight, maxScroll * 0.65);

    if (totalSec > 0 && maxScroll > 0) {
      viewport.scrollTop += (contentHeight / totalSec) * dt;
      if (viewport.scrollTop >= maxScroll - 1) {
        playing = false;
        applyVisuals();
        return;
      }
    }
    rafId = pipWin.requestAnimationFrame(step);
  };

  const startPlayback = () => {
    stopCountdown();
    if (currentSettings.countdown > 0 && viewport.scrollTop < 12) {
      let remaining = currentSettings.countdown;
      countdownEl.textContent = String(remaining);
      countdownEl.classList.add('visible');
      countdownTimer = pipWin.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          stopCountdown();
          playing = true;
          applyVisuals();
          rafId = pipWin.requestAnimationFrame(step);
        } else {
          countdownEl.textContent = String(remaining);
        }
      }, 1000);
      return;
    }
    playing = true;
    applyVisuals();
    rafId = pipWin.requestAnimationFrame(step);
  };

  const togglePlay = () => {
    if (playing || countdownTimer !== null) {
      stopCountdown();
      playing = false;
      stopLoop();
      applyVisuals();
    } else {
      startPlayback();
    }
  };

  const restart = () => {
    stopCountdown();
    playing = false;
    stopLoop();
    viewport.scrollTop = 0;
    applyVisuals();
  };

  const cleanup = () => {
    if (closed) return;
    closed = true;
    stopCountdown();
    stopLoop();
    if (resizeTimer !== null) {
      pipWin.clearTimeout(resizeTimer);
      resizeTimer = null;
    }
    playing = false;
    onClose?.();
  };

  playBtn.addEventListener('click', togglePlay);
  restartBtn.addEventListener('click', restart);
  viewport.addEventListener('click', togglePlay);

  sizeButtons.forEach(({ preset, btn }) => {
    btn.addEventListener('click', () => {
      applyWindowResize(preset.size);
      onSizeChange?.(preset.size);
    });
  });

  fontDownBtn.addEventListener('click', () => {
    const fontSize = Math.max(20, currentSettings.fontSize - 2);
    currentSettings.fontSize = fontSize;
    applyVisuals();
    onSettingsChange?.({ fontSize });
  });

  fontUpBtn.addEventListener('click', () => {
    const fontSize = Math.min(48, currentSettings.fontSize + 2);
    currentSettings.fontSize = fontSize;
    applyVisuals();
    onSettingsChange?.({ fontSize });
  });

  mirrorBtn.addEventListener('click', () => {
    const mirrorText = !currentSettings.mirrorText;
    currentSettings.mirrorText = mirrorText;
    applyVisuals();
    onSettingsChange?.({ mirrorText });
  });

  wpmSlider.addEventListener('input', () => {
    const wpm = Number(wpmSlider.value);
    currentSettings.wpm = wpm;
    wpmLabel.textContent = `${wpm} WPM`;
    onSettingsChange?.({ wpm });
  });

  opacitySlider.addEventListener('input', () => {
    const bgTransparency = Number(opacitySlider.value);
    currentSettings.bgTransparency = bgTransparency;
    applyOpacity();
    onSettingsChange?.({ bgTransparency });
  });

  closeBtn.addEventListener('click', () => {
    cleanup();
    pipWin.close();
  });

  pipWin.addEventListener('resize', () => {
    if (resizeTimer !== null) pipWin.clearTimeout(resizeTimer);
    resizeTimer = pipWin.setTimeout(() => {
      resizeTimer = null;
      if (closed || pipWin.closed) return;
      const next = clampFloatSize({
        width: pipWin.outerWidth || pipWin.innerWidth,
        height: pipWin.outerHeight || pipWin.innerHeight,
      });
      currentSize = next;
      applySizeHighlight();
      onSizeChange?.(next);
    }, 180);
  });

  pipWin.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'r' || e.key === 'R') {
      restart();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const wpm = Math.min(300, currentSettings.wpm + 5);
      currentSettings.wpm = wpm;
      applyVisuals();
      onSettingsChange?.({ wpm });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const wpm = Math.max(60, currentSettings.wpm - 5);
      currentSettings.wpm = wpm;
      applyVisuals();
      onSettingsChange?.({ wpm });
    } else if (e.key === 'm' || e.key === 'M') {
      const mirrorText = !currentSettings.mirrorText;
      currentSettings.mirrorText = mirrorText;
      applyVisuals();
      onSettingsChange?.({ mirrorText });
    } else if (e.key === 'Escape') {
      cleanup();
      pipWin.close();
    }
  });

  pipWin.addEventListener('pagehide', cleanup);

  applyVisuals();

  return {
    win: pipWin,
    update(script, settings) {
      if (closed) return;
      currentScript = script;
      currentSettings = { ...settings };
      applyVisuals();
    },
    resize(size) {
      if (closed || pipWin.closed) return;
      applyWindowResize(size);
    },
    close() {
      cleanup();
      if (!pipWin.closed) {
        pipWin.close();
      }
    },
  };
}
