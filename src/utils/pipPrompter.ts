import type { Script, StudioSettings } from '../types/reed';

const TEXT_COLORS: Record<StudioSettings['textColor'], string> = {
  white: '#F9FAF6',
  cream: '#F5EEDB',
  amber: '#F3C878',
};

const STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #121412;
    color: #F9FAF6;
    font-family: "Plus Jakarta Sans", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    user-select: none;
  }
  .shell {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    position: relative;
  }
  .toolbar {
    height: 40px;
    padding: 0 10px 0 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border-bottom: 1px solid rgba(249, 250, 246, 0.12);
    background: #171A17;
    flex-shrink: 0;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #A5D0B9;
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
    gap: 4px;
    flex-shrink: 0;
  }
  button {
    appearance: none;
    border: 1px solid rgba(249, 250, 246, 0.18);
    background: rgba(249, 250, 246, 0.06);
    color: #F9FAF6;
    border-radius: 6px;
    height: 26px;
    min-width: 26px;
    padding: 0 8px;
    font-size: 11px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  button:hover { background: rgba(249, 250, 246, 0.16); }
  button.primary {
    background: #A5D0B9;
    color: #122119;
    border-color: #A5D0B9;
  }
  button.active {
    border-color: #A5D0B9;
    color: #A5D0B9;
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
    inset: 40px 0 36px 0;
    display: none;
    align-items: center;
    justify-content: center;
    font-size: 72px;
    font-weight: 700;
    color: #A5D0B9;
    background: rgba(18, 20, 18, 0.7);
    pointer-events: none;
    z-index: 5;
    font-variant-numeric: tabular-nums;
  }
  .countdown.visible { display: flex; }
  .footer {
    height: 36px;
    padding: 0 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border-top: 1px solid rgba(249, 250, 246, 0.12);
    background: #171A17;
    font-size: 11px;
    color: rgba(249, 250, 246, 0.8);
    flex-shrink: 0;
  }
  .group {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .mono {
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
    min-width: 58px;
  }
  input[type="range"] {
    width: 96px;
    accent-color: #A5D0B9;
    cursor: pointer;
  }
  .hint {
    color: rgba(249, 250, 246, 0.52);
    font-size: 11px;
  }
`;

export interface PipController {
  win: Window;
  update: (script: Script | null, settings: StudioSettings) => void;
  close: () => void;
}

export function mountDocumentPipPrompter(
  pipWin: Window,
  initialScript: Script | null,
  initialSettings: StudioSettings,
  onSettingsChange?: (patch: Partial<StudioSettings>) => void,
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

  const playBtn = makeBtn('Play', 'Play / Pause (Space)', 'primary');
  const restartBtn = makeBtn('↺', 'Restart (R)');
  const fontDownBtn = makeBtn('A-', 'Smaller text');
  const fontUpBtn = makeBtn('A+', 'Larger text');
  const mirrorBtn = makeBtn('Mirror', 'Mirror text (M)');
  const closeBtn = makeBtn('×', 'Close floating window');

  controls.appendChild(playBtn);
  controls.appendChild(restartBtn);
  controls.appendChild(fontDownBtn);
  controls.appendChild(fontUpBtn);
  controls.appendChild(mirrorBtn);
  controls.appendChild(closeBtn);

  toolbar.appendChild(brand);
  toolbar.appendChild(controls);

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
  wpmLabel.className = 'mono';
  const wpmSlider = doc.createElement('input');
  wpmSlider.type = 'range';
  wpmSlider.min = '60';
  wpmSlider.max = '300';
  wpmSlider.step = '5';
  wpmSlider.setAttribute('aria-label', 'Reading speed WPM');
  wpmGroup.appendChild(wpmLabel);
  wpmGroup.appendChild(wpmSlider);

  const hint = doc.createElement('span');
  hint.className = 'hint';
  hint.textContent = 'Stays above camera & apps';

  footer.appendChild(wpmGroup);
  footer.appendChild(hint);

  shell.appendChild(toolbar);
  shell.appendChild(viewport);
  shell.appendChild(guide);
  shell.appendChild(countdownEl);
  shell.appendChild(footer);
  doc.body.appendChild(shell);

  let currentScript = initialScript;
  let currentSettings = { ...initialSettings };
  let playing = false;
  let rafId: number | null = null;
  let lastTs = 0;
  let countdownTimer: number | null = null;
  let closed = false;

  const countWords = (text: string) => {
    const t = text.trim();
    return t ? t.split(/\s+/).length : 0;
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
    playing = false;
    onClose?.();
  };

  playBtn.addEventListener('click', togglePlay);
  restartBtn.addEventListener('click', restart);
  viewport.addEventListener('click', togglePlay);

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

  closeBtn.addEventListener('click', () => {
    cleanup();
    pipWin.close();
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
    close() {
      cleanup();
      if (!pipWin.closed) {
        pipWin.close();
      }
    },
  };
}
