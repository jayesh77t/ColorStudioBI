import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useThemeStore } from '../../store/themeStore';
import { expectNoA11yViolations } from '../../test/a11y';
import { resetThemeStore } from '../../test/storeUtils';
import { SavedThemesPanel } from './SavedThemesPanel';

const seed = (...names: string[]) =>
  act(() => {
    for (const name of names) useThemeStore.getState().saveCurrentTheme(name);
  });

describe('SavedThemesPanel', () => {
  beforeEach(() => resetThemeStore());

  it('has no accessibility violations with and without themes', async () => {
    const { container } = render(<SavedThemesPanel />);
    await expectNoA11yViolations(container);
    seed('One', 'Two');
    await expectNoA11yViolations(container);
  });

  it('saves the current theme under the typed name', async () => {
    const user = userEvent.setup();
    render(<SavedThemesPanel />);
    await user.type(screen.getByLabelText('Save current theme'), 'Quarterly Review');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(useThemeStore.getState().savedThemes.map((t) => t.name)).toEqual(['Quarterly Review']);
    expect(screen.getByRole('button', { name: 'Rename Quarterly Review' })).toBeInTheDocument();
  });

  it('asks for confirmation before deleting, and can be cancelled', async () => {
    const user = userEvent.setup();
    seed('Keep me');
    render(<SavedThemesPanel />);

    await user.click(screen.getByRole('button', { name: 'Delete Keep me' }));
    expect(useThemeStore.getState().savedThemes).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Keep' }));
    expect(useThemeStore.getState().savedThemes).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Delete Keep me' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(useThemeStore.getState().savedThemes).toHaveLength(0);
  });

  it('renames with Enter and cancels with Escape', async () => {
    const user = userEvent.setup();
    seed('Original');
    render(<SavedThemesPanel />);

    await user.click(screen.getByRole('button', { name: 'Rename Original' }));
    await user.keyboard('{Control>}a{/Control}Escaped{Escape}');
    expect(useThemeStore.getState().savedThemes[0].name).toBe('Original');

    await user.click(screen.getByRole('button', { name: 'Rename Original' }));
    await user.keyboard('{Control>}a{/Control}Renamed{Enter}');
    expect(useThemeStore.getState().savedThemes[0].name).toBe('Renamed');
  });

  it('requires a second click to clear all data', async () => {
    const user = userEvent.setup();
    seed('A', 'B');
    render(<SavedThemesPanel />);
    await user.click(screen.getByRole('button', { name: 'Clear local saved data' }));
    expect(useThemeStore.getState().savedThemes).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Confirm Clear' }));
    expect(useThemeStore.getState().savedThemes).toHaveLength(0);
  });
});
