import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { DEFAULT_THEME } from './data/presets';
import { useThemeStore } from './store/themeStore';
import { expectNoA11yViolations } from './test/a11y';
import { resetThemeStore } from './test/storeUtils';

const setPrimary = (hex: string) =>
  act(() => {
    useThemeStore.getState().patchTheme((t) => {
      t.colors.primary = hex;
      return t;
    });
  });

describe('App', () => {
  beforeEach(() => resetThemeStore());

  it('renders the landmarks and a skip link', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: 'Skip to dashboard preview' })).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Theme Studio Tools' })).toBeInTheDocument();
    expect(screen.getByRole('main', { name: 'Dashboard preview' })).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('has no detectable accessibility violations in the default view', async () => {
    const { container } = render(<App />);
    await expectNoA11yViolations(container);
  });

  it.each(['revenue', 'sales', 'finance', 'hr', 'marketing'] as const)(
    'has no accessibility violations for the %s dashboard',
    async (mode) => {
      act(() => useThemeStore.getState().setDashboardMode(mode));
      const { container } = render(<App />);
      await expectNoA11yViolations(container);
    }
  );

  it.each(['tablet', 'mobile'] as const)('has no accessibility violations in %s preview', async (viewport) => {
    act(() => useThemeStore.getState().setViewport(viewport));
    const { container } = render(<App />);
    await expectNoA11yViolations(container);
  });

  it('every tool panel opens without accessibility violations', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Theme Studio Tools' });

    for (const button of within(nav).getAllByRole('button')) {
      await user.click(button);
      const name = button.getAttribute('aria-label')!;
      const panel = await screen.findByRole('region', { name: `${name} panel` });
      // Wait for the lazy panel to replace its loading skeleton.
      await waitFor(() => expect(screen.queryByRole('status', { name: 'Loading panel' })).not.toBeInTheDocument());
      // Audit the panel and the rail only; the dashboard preview has its own tests above.
      await expectNoA11yViolations(panel);
    }
    await expectNoA11yViolations(nav);
    expect(container).toBeInTheDocument();
  }, 60_000);

  it('marks the active tool in the rail', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Colors' }));
    expect(screen.getByRole('button', { name: 'Colors' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('collapses and expands the tool drawer', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.queryByRole('region', { name: /panel$/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(screen.getByRole('region', { name: /panel$/ })).toBeInTheDocument();
  });

  describe('keyboard shortcuts', () => {
    it('undoes with Ctrl+Z and redoes with Ctrl+Shift+Z and Ctrl+Y', async () => {
      const user = userEvent.setup();
      render(<App />);
      setPrimary('#123456');

      await user.keyboard('{Control>}z{/Control}');
      expect(useThemeStore.getState().theme.colors.primary).toBe(DEFAULT_THEME.colors.primary);

      await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
      expect(useThemeStore.getState().theme.colors.primary).toBe('#123456');

      await user.keyboard('{Control>}z{/Control}{Control>}y{/Control}');
      expect(useThemeStore.getState().theme.colors.primary).toBe('#123456');
    });

    it('does not hijack undo while typing in a text field', async () => {
      const user = userEvent.setup();
      render(<App />);
      setPrimary('#123456');
      await user.click(screen.getByLabelText('Theme name'));
      await user.keyboard('{Control>}z{/Control}');
      expect(useThemeStore.getState().theme.colors.primary).toBe('#123456');
    });

    it('leaves full screen with Escape', async () => {
      render(<App />);
      act(() => useThemeStore.getState().setFullScreen(true));
      expect(screen.getByRole('button', { name: 'Exit preview' })).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      expect(useThemeStore.getState().fullScreen).toBe(false);
    });
  });

  describe('dialogs', () => {
    it('opens Export, ignores undo shortcuts while open, and restores focus on Escape', async () => {
      const user = userEvent.setup();
      render(<App />);
      setPrimary('#123456');

      const exportButton = screen.getByRole('button', { name: 'Export' });
      await user.click(exportButton);
      const dialog = await screen.findByRole('dialog', { name: 'Export Power BI Theme JSON' });
      expect(dialog).toBeInTheDocument();

      await user.keyboard('{Control>}z{/Control}');
      expect(useThemeStore.getState().theme.colors.primary).toBe('#123456');

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(exportButton).toHaveFocus();
    });

    it('opens Import from the toolbar', async () => {
      const user = userEvent.setup();
      render(<App />);
      await user.click(screen.getByRole('button', { name: 'Import theme' }));
      expect(await screen.findByRole('dialog', { name: 'Import Power BI Theme JSON' })).toBeInTheDocument();
    });
  });

  describe('toolbar', () => {
    it('disables undo and redo when there is no history', () => {
      render(<App />);
      expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
    });

    it('enables undo after an edit', () => {
      render(<App />);
      setPrimary('#123456');
      expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();
    });

    it('switches the preview device and exposes the selection', async () => {
      const user = userEvent.setup();
      render(<App />);
      await user.click(screen.getByRole('button', { name: 'Mobile preview' }));
      expect(useThemeStore.getState().viewport).toBe('mobile');
      expect(screen.getByRole('button', { name: 'Mobile preview' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('keeps zoom within its limits', async () => {
      const user = userEvent.setup();
      render(<App />);
      act(() => useThemeStore.getState().setZoom(60));
      expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
      await user.click(screen.getByRole('button', { name: 'Zoom in' }));
      expect(useThemeStore.getState().zoom).toBe(70);
    });

    it('renames the theme without creating undo steps', async () => {
      const user = userEvent.setup();
      render(<App />);
      const input = screen.getByLabelText('Theme name');
      await user.clear(input);
      await user.type(input, 'My Theme');
      expect(useThemeStore.getState().theme.name).toBe('My Theme');
      expect(useThemeStore.getState().past).toHaveLength(0);
    });
  });

  describe('toasts', () => {
    it('announces messages in a live region and can be dismissed', async () => {
      const user = userEvent.setup();
      render(<App />);
      act(() => useThemeStore.getState().showToast('Saved!', 'success'));
      expect(screen.getByRole('status')).toHaveTextContent('Saved!');

      act(() => useThemeStore.getState().showToast('Broke', 'error'));
      expect(screen.getByRole('alert')).toHaveTextContent('Broke');

      await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('interactive chart', () => {
    it('lets keyboard users move through daily revenue with the arrow keys', async () => {
      const user = userEvent.setup();
      render(<App />);
      const chart = screen.getByRole('slider', { name: /Daily revenue/ });
      expect(chart).toHaveAttribute('aria-valuenow', '13');

      chart.focus();
      await user.keyboard('{ArrowRight}{ArrowRight}');
      expect(chart).toHaveAttribute('aria-valuenow', '15');
      expect(chart.getAttribute('aria-valuetext')).toMatch(/^Day 15: revenue \$/);

      await user.keyboard('{Home}');
      expect(chart).toHaveAttribute('aria-valuenow', '1');
      await user.keyboard('{ArrowLeft}');
      expect(chart).toHaveAttribute('aria-valuenow', '1');
      await user.keyboard('{End}');
      expect(chart).toHaveAttribute('aria-valuenow', '30');
    });
  });
});
