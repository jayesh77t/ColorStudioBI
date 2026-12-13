import React from 'react';
import { Info, Lock, ShieldCheck, Sparkles } from 'lucide-react';

export const AboutPrivacyPanel: React.FC = () => {
  return (
    // This panel has no interactive controls, so the container itself must be focusable for
    // keyboard users to be able to scroll it (WCAG 2.1.1).
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div tabIndex={0} role="region" aria-label="About and privacy details" className="space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">About &amp; Privacy</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Browser-first Power BI theme designer with zero accounts or paywalls.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-600">
        <div className="font-semibold text-slate-900">ColorStudio BI</div>
        <p className="mt-1">
          Design, preview, and export Microsoft Power BI Desktop JSON report themes in real time
          across Revenue, Sales, Finance, HR, and Marketing dashboards—including curated
          colorblind-safe palettes (Okabe-Ito, Paul Tol, IBM Safe, Viridis) and a color vision
          simulator.
        </p>
      </div>

      <div className="space-y-2.5">
        <div className="flex gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <div className="text-xs text-slate-600">
            <div className="font-semibold text-slate-900">Local Image Extraction</div>
            Uploaded images are quantized directly on an HTML5 canvas inside your browser—never
            sent to a server.
          </div>
        </div>

        <div className="flex gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" aria-hidden="true" />
          <div className="text-xs text-slate-600">
            <div className="font-semibold text-slate-900">Local Theme Storage</div>
            Saved themes and favorite presets stay in your browser&apos;s localStorage. No account,
            signup, or subscription is required.
          </div>
        </div>

        <div className="flex gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" aria-hidden="true" />
          <div className="text-xs text-slate-600">
            <div className="font-semibold text-slate-900">Optional AI Prompts</div>
            Only text prompts submitted in the AI Theme Prompt tab are sent to generate palette
            JSON. Prompts are limited to 600 characters and are not stored.
          </div>
        </div>

        <div className="flex gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" aria-hidden="true" />
          <div className="text-xs text-slate-600">
            <div className="font-semibold text-slate-900">Web Fonts</div>
            Interface and preview fonts load from Google Fonts, so your browser contacts Google to
            download them. No theme data is included in those requests.
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
        <div className="font-semibold text-slate-800">How to import into Power BI Desktop</div>
        <ol className="mt-1.5 list-decimal space-y-1 pl-4">
          <li>Click Export in the top toolbar and download your `.json` file.</li>
          <li>Open Power BI Desktop and go to View → Themes → Browse for themes.</li>
          <li>Select the downloaded file to apply your colors, typography, and card styles.</li>
        </ol>
      </div>
    </div>
  );
};
