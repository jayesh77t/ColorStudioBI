import type { DashboardMode, PowerBiExportOptions } from '../types/theme';

export const DASHBOARD_MODES: ReadonlyArray<{ id: DashboardMode; label: string }> = [
  { id: 'revenue', label: 'Revenue' },
  { id: 'sales', label: 'Sales' },
  { id: 'finance', label: 'Finance' },
  { id: 'hr', label: 'HR' },
  { id: 'marketing', label: 'Marketing' },
];

export const FONT_OPTIONS: readonly string[] = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Manrope',
  'Outfit',
  'Public Sans',
  'Segoe UI',
  'Aptos',
  'Arial',
  'Helvetica',
  'Verdana',
];

export const POWERBI_EXPORT_OPTIONS: ReadonlyArray<{
  key: keyof PowerBiExportOptions;
  label: string;
}> = [
  { key: 'preserveTransparentOverlays', label: 'Keep textboxes & shapes transparent' },
  { key: 'applyChartBackgrounds', label: 'Apply card backgrounds to charts' },
  { key: 'applyKpiCardBackgrounds', label: 'Apply card backgrounds to KPI cards' },
  { key: 'includeDropShadows', label: 'Include drop shadows' },
];
