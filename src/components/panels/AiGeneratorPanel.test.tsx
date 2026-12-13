import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME } from '../../data/presets';
import { useThemeStore } from '../../store/themeStore';
import { expectNoA11yViolations } from '../../test/a11y';
import { resetThemeStore } from '../../test/storeUtils';
import { AiGeneratorPanel } from './AiGeneratorPanel';

const AI_RESPONSE = {
  name: 'Ocean Breeze',
  isDark: true,
  colors: {
    primary: '#0072B2',
    secondary: '#56B4E9',
    accent: '#F0E442',
    background: '#0B1220',
    canvas: '#101828',
    card: '#182230',
    cardSecondary: '#1F2A3A',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    muted: '#94A3B8',
    border: '#2A3648',
    good: '#22C55E',
    neutral: '#FACC15',
    bad: '#F87171',
    dataColors: ['#0072B2', '#D55E00', '#009E73', '#CC79A7', '#56B4E9'],
  },
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('AiGeneratorPanel', () => {
  beforeEach(() => resetThemeStore());

  it('has no accessibility violations', async () => {
    const { container } = render(<AiGeneratorPanel />);
    await expectNoA11yViolations(container);
  });

  it('requires a description before calling the API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    render(<AiGeneratorPanel />);
    await userEvent.click(screen.getByRole('button', { name: 'Generate Theme' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a theme description first.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the prompt and mode, then applies the returned theme', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(AI_RESPONSE));
    const user = userEvent.setup();
    render(<AiGeneratorPanel />);

    await user.type(screen.getByLabelText('Theme description'), '  ocean dashboard ');
    await user.click(screen.getByRole('button', { name: 'Dark' }));
    await user.click(screen.getByRole('button', { name: 'Generate Theme' }));

    await waitFor(() => expect(useThemeStore.getState().theme.name).toBe('Ocean Breeze'));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/ai/generate-theme');
    expect(JSON.parse(String(init?.body))).toEqual({ prompt: 'ocean dashboard', mode: 'dark' });

    const { theme } = useThemeStore.getState();
    expect(theme.colors.primary).toBe('#0072B2');
    expect(theme.chartSettings.tooltipStyle).toBe('dark');
    // Unrelated user settings survive.
    expect(theme.typography).toEqual(DEFAULT_THEME.typography);
  });

  it('shows the server error message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ error: 'Too many theme requests.' }, 429));
    const user = userEvent.setup();
    render(<AiGeneratorPanel />);
    await user.type(screen.getByLabelText('Theme description'), 'x');
    await user.click(screen.getByRole('button', { name: 'Generate Theme' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many theme requests.');
    expect(useThemeStore.getState().theme.name).toBe(DEFAULT_THEME.name);
  });

  it('copes with a non-JSON error page from a proxy', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));
    const user = userEvent.setup();
    render(<AiGeneratorPanel />);
    await user.type(screen.getByLabelText('Theme description'), 'x');
    await user.click(screen.getByRole('button', { name: 'Generate Theme' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('HTTP 502');
  });

  it('sanitizes a malformed response instead of applying it', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ name: 'Weird', colors: { primary: 'javascript:alert(1)', dataColors: 'nope' } })
    );
    const user = userEvent.setup();
    render(<AiGeneratorPanel />);
    await user.type(screen.getByLabelText('Theme description'), 'x');
    await user.click(screen.getByRole('button', { name: 'Generate Theme' }));
    await waitFor(() => expect(useThemeStore.getState().theme.name).toBe('Weird'));
    expect(useThemeStore.getState().theme.colors.primary).toBe(DEFAULT_THEME.colors.primary);
    expect(useThemeStore.getState().theme.colors.dataColors).toEqual(DEFAULT_THEME.colors.dataColors);
  });

  it('shows a network failure and re-enables the button', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const user = userEvent.setup();
    render(<AiGeneratorPanel />);
    await user.type(screen.getByLabelText('Theme description'), 'x');
    await user.click(screen.getByRole('button', { name: 'Generate Theme' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to fetch');
    expect(screen.getByRole('button', { name: 'Generate Theme' })).toBeEnabled();
  });

  it('aborts the request when the panel unmounts', async () => {
    let signal: AbortSignal | undefined | null;
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
      signal = init?.signal;
      return new Promise(() => {});
    });
    const user = userEvent.setup();
    const { unmount } = render(<AiGeneratorPanel />);
    await user.type(screen.getByLabelText('Theme description'), 'x');
    await user.click(screen.getByRole('button', { name: 'Generate Theme' }));
    expect(screen.getByRole('button', { name: /Generating/ })).toBeDisabled();

    unmount();
    expect(signal?.aborted).toBe(true);
  });

  it('limits prompt length to match the server', () => {
    render(<AiGeneratorPanel />);
    expect(screen.getByLabelText('Theme description')).toHaveAttribute('maxlength', '600');
  });
});
