import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, Download } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { POWERBI_EXPORT_OPTIONS } from '../../data/uiOptions';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { downloadTextFile, sanitizeFilename } from '../../utils/download';
import { themeToPowerBiJson, validatePowerBiJson } from '../../utils/powerbiJson';
import { Modal } from '../ui/Modal';

interface ExportModalProps {
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ onClose }) => {
  const theme = useThemeStore((s) => s.theme);
  const patchTheme = useThemeStore((s) => s.patchTheme);
  const showToast = useThemeStore((s) => s.showToast);
  const [filename, setFilename] = useState('ColorStudioBI_Theme');
  const { copied, copy } = useCopyToClipboard(1500);

  const jsonOutput = useMemo(() => themeToPowerBiJson(theme), [theme]);
  const validation = useMemo(() => validatePowerBiJson(jsonOutput), [jsonOutput]);

  const cleanFilename = `${sanitizeFilename(filename)}.json`;

  const handleCopy = async () => {
    if (await copy(jsonOutput)) showToast('Copied Power BI theme JSON', 'success');
  };

  const handleDownload = () => {
    if (!validation.valid) {
      showToast('Cannot export invalid theme JSON', 'error');
      return;
    }
    downloadTextFile(cleanFilename, jsonOutput);
    showToast(`Downloaded ${cleanFilename}`, 'success');
  };

  return (
    <Modal
      title="Export Power BI Theme JSON"
      description="Schema-compatible theme file ready for Power BI Desktop (View → Themes → Browse for themes)."
      onClose={onClose}
      widthClass="max-w-2xl"
    >
      <div className="mt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700" htmlFor="export-filename">
              Filename
            </label>
            <div className="flex items-center rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5">
              <input
                id="export-filename"
                data-autofocus
                type="text"
                value={filename}
                maxLength={80}
                onChange={(e) => setFilename(e.target.value)}
                className="font-mono-code w-48 bg-transparent text-xs text-slate-900 outline-none"
              />
              <span className="font-mono-code text-xs text-slate-600" aria-hidden="true">
                .json
              </span>
            </div>
          </div>

          <div
            role="status"
            className={`flex items-center gap-1.5 text-xs font-medium ${
              validation.valid ? 'text-emerald-800' : 'text-red-800'
            }`}
          >
            {validation.valid ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-700" aria-hidden="true" />
            )}
            {validation.valid ? 'Validated for Power BI Desktop' : validation.errors[0]}
          </div>
        </div>

        <fieldset className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
          <legend className="sr-only">Power BI export options</legend>
          {POWERBI_EXPORT_OPTIONS.map((opt) => (
            <label
              key={opt.key}
              className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700"
            >
              <input
                type="checkbox"
                checked={theme.powerBiExport[opt.key]}
                onChange={(e) =>
                  patchTheme((prev) => {
                    prev.powerBiExport[opt.key] = e.target.checked;
                    return prev;
                  }, true)
                }
                className="h-3.5 w-3.5 cursor-pointer accent-slate-900"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </fieldset>

        {/* A read-only textarea is natively focusable and scrollable, and makes select-all easy. */}
        <textarea
          readOnly
          wrap="off"
          rows={12}
          spellCheck={false}
          aria-label="Theme JSON preview"
          value={jsonOutput}
          className="font-mono-code studio-scroll block w-full resize-none rounded-xl border border-slate-800 bg-slate-950 p-4 text-[11px] leading-5 text-emerald-200"
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex h-5 w-44 overflow-hidden rounded-md border border-black/10"
          aria-hidden="true"
        >
          {theme.colors.dataColors.slice(0, 8).map((c, idx) => (
            <div key={idx} className="flex-1" style={{ backgroundColor: c }} />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy JSON'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download {cleanFilename}
          </button>
        </div>
      </div>
    </Modal>
  );
};
