import React, { useState, useMemo, useRef, useEffect } from 'react';
import { AppShell } from '../components/AppShell';
import type { ScreenId, Script } from '../types/reed';
import { countWords, estimateSeconds, formatDuration } from '../types/reed';

interface ScriptsLibraryScreenProps {
  scripts: Script[];
  wpm: number;
  onNavigate: (screen: ScreenId) => void;
  onCreateScript: () => void;
  onEditScript: (id: string) => void;
  onOpenStudio: (id: string) => void;
  onDuplicateScript: (id: string) => void;
  onDeleteScript: (id: string) => void;
  onRestoreSamples: () => void;
}

export function ScriptsLibraryScreen({
  scripts,
  wpm,
  onNavigate,
  onCreateScript,
  onEditScript,
  onOpenStudio,
  onDuplicateScript,
  onDeleteScript,
  onRestoreSamples,
}: ScriptsLibraryScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewTab, setViewTab] = useState<'all' | 'no-results' | 'empty'>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Script | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    }
    if (openMenuId) {
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }
  }, [openMenuId]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scripts;
    return scripts.filter(
      (s) => s.title.toLowerCase().includes(q) || s.body.toLowerCase().includes(q)
    );
  }, [scripts, searchQuery]);

  const activeView: 'list' | 'no-results' | 'empty' =
    viewTab === 'empty' || scripts.length === 0
      ? 'empty'
      : viewTab === 'no-results' || (searchQuery.trim() && filtered.length === 0)
      ? 'no-results'
      : 'list';

  const recentGroup = filtered.slice(0, 2);
  const libraryGroup = filtered.slice(2);

  function renderCard(script: Script) {
    const words = countWords(script.body);
    const est = formatDuration(estimateSeconds(words, wpm));
    const isMenuOpen = openMenuId === script.id;

    return (
      <article
        key={script.id}
        className="relative bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 flex items-start justify-between gap-3 transition-colors hover:border-light-outline dark:hover:border-dark-outline"
      >
        <button
          type="button"
          onClick={() => onOpenStudio(script.id)}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-[4px]"
        >
          <h3 className="font-title text-[15px] leading-[20px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
            {script.title}
          </h3>
          <p className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums mt-1">
            {words} words · {est} · {script.updatedAtLabel}
          </p>
        </button>

        <button
          type="button"
          aria-label={`Actions for ${script.title}`}
          onClick={() => setOpenMenuId(isMenuOpen ? null : script.id)}
          className="w-9 h-9 -mr-1 -mt-1 inline-flex items-center justify-center rounded-[4px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            more_vert
          </span>
        </button>

        {isMenuOpen && (
          <div className="absolute right-4 top-12 z-20 w-44 rounded-[8px] bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-lg py-1">
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                onEditScript(script.id);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-left font-body text-[14px] text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                onDuplicateScript(script.id);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-left font-body text-[14px] text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">content_copy</span>
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                setDeleteTarget(script);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-left font-body text-[14px] text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container/40"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
              <span>Delete</span>
            </button>
          </div>
        )}
      </article>
    );
  }

  return (
    <AppShell
      activeTab="scripts"
      onNavigate={onNavigate}
      onQuickCreate={onCreateScript}
    >
      <div className="flex flex-col gap-5">
        {/* Page Title & Create Action */}
        <section className="flex items-center justify-between gap-4 pt-1">
          <h1 className="font-headline text-[24px] lg:text-[32px] leading-[30px] lg:leading-[38px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Your scripts
          </h1>
          <button
            type="button"
            onClick={onCreateScript}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13px] font-semibold transition-colors hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
            <span>New script</span>
          </button>
        </section>

        {/* Search Input */}
        <label className="relative flex items-center max-w-lg">
          <span className="sr-only">Search scripts</span>
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (viewTab !== 'all') setViewTab('all');
            }}
            placeholder="Search scripts by title or keyword"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-[4px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-[14px] placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary focus:outline-none"
          />
        </label>

        {/* Organization & State Tabs */}
        <div className="flex items-center gap-1 border-b border-light-outline-variant dark:border-dark-outline-variant pb-2.5">
          <button
            type="button"
            onClick={() => setViewTab('all')}
            className={`px-3 py-1.5 min-h-[36px] rounded-[4px] font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              viewTab === 'all' && !(searchQuery.trim() && filtered.length === 0)
                ? 'bg-light-surface-container text-light-on-surface dark:bg-dark-surface-container-high dark:text-dark-on-surface'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
            }`}
          >
            All ({scripts.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('no-results')}
            className={`px-3 py-1.5 min-h-[36px] rounded-[4px] font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              viewTab === 'no-results'
                ? 'bg-light-surface-container text-light-on-surface dark:bg-dark-surface-container-high dark:text-dark-on-surface'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
            }`}
          >
            No results
          </button>
          <button
            type="button"
            onClick={() => setViewTab('empty')}
            className={`px-3 py-1.5 min-h-[36px] rounded-[4px] font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              viewTab === 'empty'
                ? 'bg-light-surface-container text-light-on-surface dark:bg-dark-surface-container-high dark:text-dark-on-surface'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
            }`}
          >
            Empty
          </button>
        </div>

        {/* Content */}
        {activeView === 'list' && (
          <div className="flex flex-col gap-4" ref={menuContainerRef}>
            {recentGroup.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Recent
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {recentGroup.map(renderCard)}
                </div>
              </section>
            )}

            {libraryGroup.length > 0 && (
              <section className="flex flex-col gap-2.5 pt-2">
                <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Saved library
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {libraryGroup.map(renderCard)}
                </div>
              </section>
            )}
          </div>
        )}

        {activeView === 'no-results' && (
          <section className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-8 flex flex-col items-center text-center gap-3 mt-2">
            <span
              className="material-symbols-outlined text-[28px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
              aria-hidden="true"
            >
              search_off
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-[17px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                No matching scripts
              </h2>
              <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Try another keyword or clear your search filter.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setViewTab('all');
              }}
              className="min-h-[42px] px-4 py-2 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold"
            >
              Clear search
            </button>
          </section>
        )}

        {activeView === 'empty' && (
          <section className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-8 flex flex-col items-center text-center gap-3 mt-2">
            <span
              className="material-symbols-outlined text-[28px] text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              article
            </span>
            <div className="flex flex-col gap-1 max-w-sm">
              <h2 className="font-title text-[17px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                Your library is empty
              </h2>
              <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Create a script to organize your talks, lessons, and video outlines.
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              <button
                type="button"
                onClick={onCreateScript}
                className="min-h-[42px] px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13px] font-semibold"
              >
                Create new script
              </button>
              {scripts.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onRestoreSamples();
                    setViewTab('all');
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold"
                >
                  Restore sample scripts
                </button>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-title"
          aria-describedby="delete-desc"
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-light-on-surface/40 backdrop-blur-[2px]"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-[12px] bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="delete-title"
              className="font-title text-[17px] font-semibold text-light-on-surface dark:text-dark-on-surface mb-2"
            >
              Delete script?
            </h2>
            <p
              id="delete-desc"
              className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6"
            >
              This will permanently remove &ldquo;{deleteTarget.title}&rdquo; from your library.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] px-4 py-2 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[14px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteScript(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="min-h-[42px] px-4 py-2 rounded-[4px] bg-light-error text-light-on-error font-label text-[14px] font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
