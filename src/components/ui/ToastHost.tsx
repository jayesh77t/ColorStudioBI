import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';

/**
 * Renders the current toast inside a persistent live region so screen readers announce
 * new messages. Errors use `role="alert"` for an assertive announcement.
 */
export const ToastHost: React.FC = () => {
  const toast = useThemeStore((s) => s.toast);
  const clearToast = useThemeStore((s) => s.clearToast);

  return (
    <div aria-live="polite" aria-atomic="true" className="pointer-events-none fixed bottom-5 right-5 z-[60]">
      {toast && (
        <div
          key={toast.id}
          role={toast.type === 'error' ? 'alert' : 'status'}
          className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 shadow-lg"
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          ) : toast.type === 'error' ? (
            <XCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Dismiss notification"
            className="cursor-pointer rounded p-0.5 text-slate-500 hover:text-slate-800"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
