import React, { useDeferredValue, useId, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { MAX_THEME_JSON_CHARS, parsePowerBiJson } from '../../utils/powerbiJson';
import { Modal } from '../ui/Modal';
import { FileDropZone } from '../ui/FileDropZone';

interface ImportModalProps {
  onClose: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ onClose }) => {
  const theme = useThemeStore((s) => s.theme);
  const commitTheme = useThemeStore((s) => s.commitTheme);
  const showToast = useThemeStore((s) => s.showToast);
  const textareaId = useId();

  const [rawJson, setRawJson] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);

  // Parse off the typing path so pasting a large theme doesn't block input.
  const deferredJson = useDeferredValue(rawJson);
  const result = useMemo(
    () => (deferredJson.trim() ? parsePowerBiJson(deferredJson, theme) : null),
    [deferredJson, theme]
  );

  const errors = fileError ? [fileError] : (result?.errors ?? []);
  const warnings = result?.warnings ?? [];
  const pendingTheme = fileError ? null : (result?.theme ?? null);

  const handleFile = async (file: File) => {
    setFileError(null);
    if (!file.name.toLowerCase().endsWith('.json')) {
      setFileError('Only .json Power BI theme files are supported.');
      return;
    }
    if (file.size > MAX_THEME_JSON_CHARS) {
      setFileError('Theme JSON file exceeds the 2 MB limit.');
      return;
    }
    try {
      const text = await file.text();
      if (!text.trim()) {
        setFileError('The selected file is empty.');
        return;
      }
      setRawJson(text);
      setFileName(file.name);
    } catch {
      setFileError('Unable to read the selected file.');
    }
  };

  const handleConfirmImport = () => {
    if (!pendingTheme) return;
    commitTheme(pendingTheme, true);
    showToast(`Imported "${pendingTheme.name}"`, 'success');
    onClose();
  };

  return (
    <Modal
      title="Import Power BI Theme JSON"
      description="Upload a .json file or paste Power BI theme JSON. You will confirm before replacing your active theme."
      onClose={onClose}
    >
      <div className="mt-4 space-y-3">
        <FileDropZone
          accept=".json,application/json"
          onFile={handleFile}
          className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-100"
        >
          <span className="flex items-center justify-center gap-2 px-4 py-4">
            <FileUp className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span>{fileName ? `Loaded: ${fileName}` : 'Choose .json theme file'}</span>
          </span>
        </FileDropZone>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor={textareaId}>
            Or paste theme JSON
          </label>
          <textarea
            id={textareaId}
            data-autofocus
            rows={6}
            spellCheck={false}
            value={rawJson}
            maxLength={MAX_THEME_JSON_CHARS}
            onChange={(e) => {
              setFileError(null);
              setFileName('');
              setRawJson(e.target.value);
            }}
            placeholder='{"name": "My Theme", "dataColors": ["#F45D22", "#FB8C5C"], "background": "#FFFFFF", "foreground": "#18181B"}'
            aria-invalid={errors.length > 0}
            aria-describedby={errors.length > 0 ? `${textareaId}-errors` : undefined}
            className="font-mono-code w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-[11px] text-slate-800 outline-none focus:border-slate-500"
          />
        </div>

        <div aria-live="polite">
          {errors.length > 0 && (
            <div
              id={`${textareaId}-errors`}
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <ul className="space-y-0.5">
                {errors.slice(0, 6).map((message) => (
                  <li key={message}>{message}</li>
                ))}
                {errors.length > 6 && <li>…and {errors.length - 6} more.</li>}
              </ul>
            </div>
          )}

          {pendingTheme && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Ready to replace current theme with &ldquo;{pendingTheme.name}&rdquo;
              </div>
              {warnings.length > 0 && (
                <div className="mt-1 text-[11px] text-amber-900">{warnings.join(' ')}</div>
              )}
              <div
                className="mt-2 flex h-4 overflow-hidden rounded-md border border-black/10"
                aria-hidden="true"
              >
                {pendingTheme.colors.dataColors.slice(0, 8).map((c, idx) => (
                  <div key={idx} className="flex-1" style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!pendingTheme}
          onClick={handleConfirmImport}
          className="cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Replace Active Theme
        </button>
      </div>
    </Modal>
  );
};
