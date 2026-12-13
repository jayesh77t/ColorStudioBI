import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME } from '../../data/presets';
import { useThemeStore } from '../../store/themeStore';
import { expectNoA11yViolations } from '../../test/a11y';
import { resetThemeStore } from '../../test/storeUtils';
import { ImportModal } from './ImportModal';

const VALID_JSON = JSON.stringify({
  name: 'Imported Brand',
  dataColors: ['#112233', '#445566', '#778899', '#AABBCC'],
  background: '#FFFFFF',
  foreground: '#101010',
});

const paste = (text: string) =>
  fireEvent.change(screen.getByLabelText('Or paste theme JSON'), { target: { value: text } });

describe('ImportModal', () => {
  beforeEach(() => resetThemeStore());

  it('has no accessibility violations', async () => {
    const { container } = render(<ImportModal onClose={() => {}} />);
    await expectNoA11yViolations(container);
  });

  it('keeps the confirm button disabled until the JSON is valid', async () => {
    render(<ImportModal onClose={() => {}} />);
    const confirm = screen.getByRole('button', { name: 'Replace Active Theme' });
    expect(confirm).toBeDisabled();

    paste('{ not json');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Syntax error/);
    expect(confirm).toBeDisabled();
  });

  it('imports a valid theme, closes, and records the change', async () => {
    const onClose = vi.fn();
    render(<ImportModal onClose={onClose} />);

    paste(VALID_JSON);
    expect(await screen.findByText(/Ready to replace current theme with/)).toHaveTextContent('Imported Brand');

    await userEvent.click(screen.getByRole('button', { name: 'Replace Active Theme' }));

    const state = useThemeStore.getState();
    expect(state.theme.name).toBe('Imported Brand');
    expect(state.theme.colors.dataColors.slice(0, 4)).toEqual(['#112233', '#445566', '#778899', '#AABBCC']);
    expect(state.past).toHaveLength(1);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('does not change the theme when cancelled', async () => {
    const onClose = vi.fn();
    render(<ImportModal onClose={onClose} />);
    paste(VALID_JSON);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
    expect(useThemeStore.getState().theme.name).toBe(DEFAULT_THEME.name);
  });

  it('rejects files that are not .json', async () => {
    const { container } = render(<ImportModal onClose={() => {}} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['x'], 'theme.txt', { type: 'text/plain' })] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Only .json Power BI theme files are supported.');
  });

  it('rejects oversized files without reading them', async () => {
    const { container } = render(<ImportModal onClose={() => {}} />);
    const big = new File(['{}'], 'big.json', { type: 'application/json' });
    Object.defineProperty(big, 'size', { value: 3 * 1024 * 1024 });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [big] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('2 MB');
  });

  it('loads a valid .json file', async () => {
    const { container } = render(<ImportModal onClose={() => {}} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([VALID_JSON], 'brand.json', { type: 'application/json' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(screen.getByText('Loaded: brand.json')).toBeInTheDocument());
    expect(await screen.findByText(/Ready to replace current theme with/)).toBeInTheDocument();
  });

  it('sanitizes hostile theme data before it reaches the store', async () => {
    render(<ImportModal onClose={() => {}} />);
    paste(
      JSON.stringify({
        name: '<img src=x onerror=alert(1)>',
        dataColors: ['#112233', '#445566'],
        textClasses: { title: { fontFace: 'Arial; background:url(//evil.example)' } },
      })
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Replace Active Theme' }));
    const { theme } = useThemeStore.getState();
    expect(theme.typography.fontFamily).toBe(DEFAULT_THEME.typography.fontFamily);
    // The name is kept as inert text; React escapes it on render.
    expect(theme.name).toBe('<img src=x onerror=alert(1)>');
  });
});
