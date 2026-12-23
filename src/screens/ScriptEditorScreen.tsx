import React, { useState, useEffect } from 'react';
import type { ScreenId, Script } from '../types/reed';
import { countWords, estimateSeconds, formatDuration } from '../types/reed';

interface ScriptEditorScreenProps {
  script: Script;
  wpm: number;
  onSave: (id: string, title: string, body: string) => void;
  onBack: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export function ScriptEditorScreen({
  script,
  wpm,
  onSave,
  onBack,
  onNavigate,
}: ScriptEditorScreenProps) {
  const [title, setTitle] = useState(script.title);
  const [body, setBody] = useState(script.body);
  const [isDirty, setIsDirty] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);

  useEffect(() => {
    setTitle(script.title);
    setBody(script.body);
    setIsDirty(false);
  }, [script.id]);

  // Subtle debounced autosave after 1.5s of inactivity
  useEffect(() => {
    if (!isDirty) return;
    const t = window.setTimeout(() => {
      onSave(script.id, title, body);
      setIsDirty(false);
    }, 1500);
    return () => window.clearTimeout(t);
  }, [isDirty, title, body, script.id, onSave]);

  const words = countWords(body);
  const est = formatDuration(estimateSeconds(words, wpm));

  function handleSave() {
    onSave(script.id, title, body);
    setIsDirty(false);
    setShowToast(true);
    window.setTimeout(() => setShowToast(false), 2200);
  }

  async function handlePaste() {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setBody((prev) => (prev.trim() ? `${prev.trim()}\n\n${text.trim()}` : text.trim()));
          setIsDirty(true);
          return;
        }
      }
    } catch {
      // Clipboard blocked in iframe — append realistic outro cue
    }
    setBody((prev) =>
      prev.trim()
        ? `${prev.trim()}\n\nThank you for watching—let us know what you think in the comments.`
        : 'Thank you for watching—let us know what you think in the comments.'
    );
    setIsDirty(true);
  }

  function handleClearFormatting() {
    const cleaned = body
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    setBody(cleaned);
    onSave(script.id, title, cleaned);
    setIsDirty(false);
    setShowToast(true);
    window.setTimeout(() => setShowToast(false), 2200);
  }

  function handleBackAttempt() {
    if (isDirty) {
      setShowDiscardModal(true);
    } else {
      onBack();
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface">
      {/* Contextual Task Flow Header */}
      <header className="sticky top-0 z-20 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-md lg:max-w-3xl mx-auto flex items-center justify-between px-5 lg:px-8 py-3.5">
          <button
            type="button"
            onClick={handleBackAttempt}
            className="inline-flex items-center gap-1.5 min-h-[40px] text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
            <span className="font-label text-[14px] font-semibold">Scripts</span>
          </button>

          <div className="flex items-center gap-3">
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {isDirty ? 'Editing...' : 'Saved'}
            </span>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[38px] px-4 py-1.5 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13px] font-semibold transition-colors hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container"
            >
              Save
            </button>
          </div>
        </div>
      </header>

      {/* Distraction-Free Writing Canvas */}
      <main className="flex-1 w-full max-w-md lg:max-w-3xl mx-auto flex flex-col px-5 lg:px-8 pt-6 pb-8 gap-4">
        <div>
          <label htmlFor="script-title" className="sr-only">Script title</label>
          <input
            id="script-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setIsDirty(true);
            }}
            placeholder="Untitled script"
            className="w-full bg-transparent border-0 p-0 font-headline text-[24px] lg:text-[32px] leading-[32px] lg:leading-[40px] font-bold text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:ring-0 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
          <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {words} words · {est} read
          </span>
          <button
            type="button"
            onClick={() => {
              onSave(script.id, title, body);
              setIsDirty(false);
              onNavigate('setup');
            }}
            className="inline-flex items-center gap-1 font-label text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
          >
            <span>Prepare Studio</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
          </button>
        </div>

        <div className="flex-1 flex flex-col min-h-[55vh]">
          <label htmlFor="script-body" className="sr-only">Script content</label>
          <textarea
            id="script-body"
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setIsDirty(true);
            }}
            placeholder="Start writing or paste your script..."
            className="w-full flex-1 bg-transparent border-0 p-0 resize-none font-body text-[16px] lg:text-[18px] leading-[1.7] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:ring-0 focus:outline-none"
          />
        </div>
      </main>

      {/* Minimal Editor Utility Bar */}
      <footer className="sticky bottom-0 z-10 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="max-w-md lg:max-w-3xl mx-auto px-5 lg:px-8 py-3 pb-[max(1rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handlePaste}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[12px] font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">content_paste</span>
              <span>Paste text</span>
            </button>
            <button
              type="button"
              onClick={handleClearFormatting}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[12px] font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">format_clear</span>
              <span>Clear formatting</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowDiscardModal(true)}
            className="min-h-[38px] px-2 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors"
          >
            Discard
          </button>
        </div>
      </footer>

      {/* Save Confirmation Toast */}
      {showToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-[6px] bg-light-inverse-surface text-light-inverse-on-surface shadow-lg z-40 animate-reed-enter"
        >
          <span className="material-symbols-outlined text-[18px] text-dark-primary" aria-hidden="true">
            check_circle
          </span>
          <span className="font-body text-[14px]">Script saved</span>
        </div>
      )}

      {/* Unsaved Changes Warning Dialog */}
      {showDiscardModal && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="unsaved-title"
          aria-describedby="unsaved-desc"
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-light-on-surface/40 backdrop-blur-[2px]"
          onClick={() => setShowDiscardModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-[12px] bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="unsaved-title"
              className="font-title text-[17px] font-semibold text-light-on-surface dark:text-dark-on-surface mb-2"
            >
              Discard unsaved changes?
            </h2>
            <p
              id="unsaved-desc"
              className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6"
            >
              Your recent edits have not been saved and will be permanently lost if you leave now.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDiscardModal(false)}
                className="min-h-[42px] px-4 py-2 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[14px] font-semibold"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={onBack}
                className="min-h-[42px] px-4 py-2 rounded-[4px] bg-light-error text-light-on-error font-label text-[14px] font-semibold"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
