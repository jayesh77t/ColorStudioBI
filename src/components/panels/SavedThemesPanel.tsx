import React, { useEffect, useId, useRef, useState } from 'react';
import { BookmarkPlus, CopyPlus, Download, Pencil, Trash2 } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useThemeStore } from '../../store/themeStore';
import { downloadTextFile, sanitizeFilename } from '../../utils/download';
import { MAX_THEME_NAME_LENGTH } from '../../utils/sanitizeTheme';
import { themeToPowerBiJson } from '../../utils/powerbiJson';
import type { DashboardTheme } from '../../types/theme';

const ICON_BUTTON = 'cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800';

export const SavedThemesPanel: React.FC = () => {
  const {
    themeName,
    savedThemes,
    saveCurrentTheme,
    loadSavedTheme,
    renameSavedTheme,
    duplicateSavedTheme,
    deleteSavedTheme,
    clearLocalData,
    showToast,
  } = useThemeStore(
    useShallow((s) => ({
      themeName: s.theme.name,
      savedThemes: s.savedThemes,
      saveCurrentTheme: s.saveCurrentTheme,
      loadSavedTheme: s.loadSavedTheme,
      renameSavedTheme: s.renameSavedTheme,
      duplicateSavedTheme: s.duplicateSavedTheme,
      deleteSavedTheme: s.deleteSavedTheme,
      clearLocalData: s.clearLocalData,
      showToast: s.showToast,
    }))
  );
  const nameInputId = useId();

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);
  /** True once the current rename session has been committed or cancelled, so blur can't repeat it. */
  const renameHandled = useRef(false);

  useEffect(() => {
    if (editingId) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [editingId]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveCurrentTheme(newName.trim() || themeName);
    setNewName('');
  };

  const handleDownloadSaved = (name: string, savedTheme: DashboardTheme) => {
    downloadTextFile(`${sanitizeFilename(name)}.json`, themeToPowerBiJson(savedTheme));
    showToast(`Exported "${name}"`, 'success');
  };

  const finishRename = (id: string, commit: boolean) => {
    if (renameHandled.current) return;
    renameHandled.current = true;
    if (commit) renameSavedTheme(id, editingName);
    setEditingId(null);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">Saved Themes</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Stored locally in your browser. Persists across reloads with no account required.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
        <label className="block text-xs font-semibold text-slate-700" htmlFor={nameInputId}>
          Save current theme
        </label>
        <div className="flex gap-1.5">
          <input
            id={nameInputId}
            type="text"
            value={newName}
            maxLength={MAX_THEME_NAME_LENGTH}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={themeName}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-500"
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Save
          </button>
        </div>
      </form>

      {savedThemes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
          No saved themes yet. Save your active theme above to keep a local copy.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {savedThemes.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-3 transition-shadow hover:shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                {editingId === item.id ? (
                  <input
                    ref={renameInputRef}
                    type="text"
                    aria-label={`Rename ${item.name}`}
                    value={editingName}
                    maxLength={MAX_THEME_NAME_LENGTH}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={() => finishRename(item.id, true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') finishRename(item.id, true);
                      if (e.key === 'Escape') finishRename(item.id, false);
                    }}
                    className="min-w-0 flex-1 rounded border border-slate-400 px-2 py-0.5 text-xs font-semibold text-slate-900 outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => loadSavedTheme(item.id)}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <span className="block truncate text-xs font-semibold text-slate-900 hover:underline">
                      {item.name}
                    </span>
                    <span className="mt-0.5 block text-[10.5px] text-slate-600">
                      Updated {new Date(item.updatedAt).toLocaleDateString()}
                    </span>
                  </button>
                )}

                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        deleteSavedTheme(item.id);
                        setConfirmDeleteId(null);
                      }}
                      className="cursor-pointer rounded bg-red-700 px-2 py-0.5 font-semibold text-white hover:bg-red-800"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="cursor-pointer rounded border border-slate-300 px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      title="Rename"
                      aria-label={`Rename ${item.name}`}
                      onClick={() => {
                        renameHandled.current = false;
                        setEditingId(item.id);
                        setEditingName(item.name);
                      }}
                      className={ICON_BUTTON}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      title="Duplicate"
                      aria-label={`Duplicate ${item.name}`}
                      onClick={() => duplicateSavedTheme(item.id)}
                      className={ICON_BUTTON}
                    >
                      <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      title="Export JSON"
                      aria-label={`Export ${item.name} as JSON`}
                      onClick={() => handleDownloadSaved(item.name, item.theme)}
                      className={ICON_BUTTON}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      title="Delete"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="cursor-pointer rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              {/* Mouse shortcut only; keyboard and screen reader users load the theme via its name button. */}
              <div
                role="presentation"
                onClick={() => loadSavedTheme(item.id)}
                className="mt-2.5 flex h-4 w-full cursor-pointer overflow-hidden rounded-md border border-black/5"
              >
                {item.theme.colors.dataColors.slice(0, 8).map((c, idx) => (
                  <span key={idx} className="flex-1" style={{ backgroundColor: c }} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t border-slate-200 pt-3">
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="w-full cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-red-50 hover:text-red-800"
          >
            Clear local saved data
          </button>
        ) : (
          <div role="alertdialog" aria-label="Confirm clearing saved data" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs">
            <div className="font-semibold text-red-900">Delete all locally saved themes?</div>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  clearLocalData();
                  setConfirmClear(false);
                }}
                className="cursor-pointer rounded-lg bg-red-700 px-3 py-1.5 font-semibold text-white hover:bg-red-800"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
