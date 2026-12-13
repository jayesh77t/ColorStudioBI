import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_PRESETS } from '../../data/presets';
import { useThemeStore } from '../../store/themeStore';
import { expectNoA11yViolations } from '../../test/a11y';
import { resetThemeStore } from '../../test/storeUtils';
import { PresetsPanel } from './PresetsPanel';

describe('PresetsPanel', () => {
  beforeEach(() => resetThemeStore());

  it('has no accessibility violations', async () => {
    const { container } = render(<PresetsPanel />);
    await expectNoA11yViolations(container);
  });

  it('lists every preset', () => {
    render(<PresetsPanel />);
    expect(screen.getAllByRole('listitem')).toHaveLength(THEME_PRESETS.length);
  });

  it('filters by search text and shows an empty state', async () => {
    const user = userEvent.setup();
    render(<PresetsPanel />);
    const search = screen.getByRole('searchbox', { name: 'Search themes' });

    await user.type(search, 'colorblind');
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('listitem').length).toBeLessThan(THEME_PRESETS.length);

    await user.clear(search);
    await user.type(search, 'zzzz-no-match');
    expect(screen.getByText('No matching themes found.')).toBeInTheDocument();
  });

  it('filters by category', async () => {
    const user = userEvent.setup();
    render(<PresetsPanel />);
    await user.click(screen.getByRole('button', { name: 'Dark' }));
    const expected = THEME_PRESETS.filter((p) => p.category === 'Dark').length;
    expect(screen.getAllByRole('listitem')).toHaveLength(expected);
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('previews on keyboard focus and applies with Enter', async () => {
    const user = userEvent.setup();
    render(<PresetsPanel />);
    const first = THEME_PRESETS[0];
    const target = THEME_PRESETS[3];

    const row = screen.getAllByRole('listitem')[3];
    // The first button in each row applies the preset; the second toggles its favorite state.
    const applyButton = within(row).getAllByRole('button')[0];
    expect(applyButton).toHaveTextContent(target.name);
    applyButton.focus();
    expect(useThemeStore.getState().previewPreset?.id).toBe(target.id);

    await user.keyboard('{Enter}');
    expect(useThemeStore.getState().theme.name).toBe(target.theme.name);
    expect(useThemeStore.getState().previewPreset).toBeNull();
    expect(first.id).not.toBe(target.id);
  });

  it('clears the preview when focus leaves', async () => {
    const user = userEvent.setup();
    render(<PresetsPanel />);
    const [firstRow] = screen.getAllByRole('listitem');
    const [apply, favorite] = within(firstRow).getAllByRole('button');

    apply.focus();
    expect(useThemeStore.getState().previewPreset?.id).toBe(THEME_PRESETS[0].id);

    // Moving to the favorite button (still inside the row) leaves the apply button, which ends the preview.
    await user.tab();
    expect(favorite).toHaveFocus();
    expect(useThemeStore.getState().previewPreset).toBeNull();
  });

  it('toggles favorites without applying the preset', async () => {
    const user = userEvent.setup();
    render(<PresetsPanel />);
    const before = useThemeStore.getState().theme.name;
    const preset = THEME_PRESETS[5];

    const fav = screen.getByRole('button', { name: `Favorite ${preset.name}` });
    await user.click(fav);
    expect(useThemeStore.getState().favorites).toContain(preset.id);
    expect(fav).toHaveAttribute('aria-pressed', 'true');
    expect(useThemeStore.getState().theme.name).toBe(before);
  });
});
