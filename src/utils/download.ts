/** Turns arbitrary user text into a safe file name stem (no path separators or reserved characters). */
export function sanitizeFilename(input: string, fallback = 'ColorStudioBI_Theme'): string {
  const cleaned = input
    .normalize('NFKD')
    .replace(/\.json$/i, '')
    .replace(/[^\w\- ]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_.\s-]+|[_.\s-]+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

/** Triggers a browser download of text content. */
export function downloadTextFile(filename: string, content: string, mimeType = 'application/json'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoke on the next tick so the browser has started the download.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
