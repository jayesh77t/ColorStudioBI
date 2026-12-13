import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as download from '../../utils/download';
import { useThemeStore } from '../../store/themeStore';
import { expectNoA11yViolations } from '../../test/a11y';
import { resetThemeStore } from '../../test/storeUtils';
import { ExportModal } from './ExportModal';

describe('ExportModal', () => {
  beforeEach(() => resetThemeStore());

  it('has no accessibility violations', async () => {
    const { container } = render(<ExportModal onClose={() => {}} />);
    await expectNoA11yViolations(container);
  });

  it('shows validated Power BI JSON for the active theme', () => {
    render(<ExportModal onClose={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('Validated for Power BI Desktop');
    const preview = screen.getByLabelText('Theme JSON preview') as HTMLTextAreaElement;
    expect(JSON.parse(preview.value).name).toBe(useThemeStore.getState().theme.name);
  });

  it('downloads under a sanitized filename', async () => {
    const downloadSpy = vi.spyOn(download, 'downloadTextFile').mockImplementation(() => {});
    const user = userEvent.setup();
    render(<ExportModal onClose={() => {}} />);

    const input = screen.getByLabelText('Filename');
    await user.clear(input);
    await user.type(input, '../../My Brand: v2.json');

    const button = screen.getByRole('button', { name: /^Download / });
    expect(button).toHaveTextContent('Download My_Brand_v2.json');
    await user.click(button);

    expect(downloadSpy).toHaveBeenCalledOnce();
    expect(downloadSpy.mock.calls[0][0]).toBe('My_Brand_v2.json');
    expect(JSON.parse(downloadSpy.mock.calls[0][1]).dataColors.length).toBeGreaterThan(0);
  });

  it('falls back to a default filename when the field is emptied', async () => {
    const user = userEvent.setup();
    render(<ExportModal onClose={() => {}} />);
    await user.clear(screen.getByLabelText('Filename'));
    expect(screen.getByRole('button', { name: /^Download / })).toHaveTextContent('ColorStudioBI_Theme.json');
  });

  it('copies the JSON to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<ExportModal onClose={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: 'Copy JSON' }));
    expect(writeText).toHaveBeenCalledOnce();
    expect(JSON.parse(writeText.mock.calls[0][0]).name).toBe(useThemeStore.getState().theme.name);
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('reports a clear error when the clipboard is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    });
    render(<ExportModal onClose={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy JSON' }));
    expect(useThemeStore.getState().toast).toMatchObject({ type: 'error' });
  });

  it('updates the output when export options change', async () => {
    render(<ExportModal onClose={() => {}} />);
    await userEvent.click(screen.getByLabelText('Apply card backgrounds to charts'));
    const preview = screen.getByLabelText('Theme JSON preview') as HTMLTextAreaElement;
    expect(JSON.parse(preview.value).visualStyles).toHaveProperty('columnChart');
  });
});
