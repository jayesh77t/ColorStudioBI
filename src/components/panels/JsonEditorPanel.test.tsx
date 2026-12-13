import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME } from '../../data/presets';
import { useThemeStore } from '../../store/themeStore';
import { expectNoA11yViolations } from '../../test/a11y';
import { resetThemeStore } from '../../test/storeUtils';
import { themeToPowerBiJson } from '../../utils/powerbiJson';
import { JsonEditorPanel } from './JsonEditorPanel';

const EDITOR = 'Power BI Theme JSON Editor';

describe('JsonEditorPanel', () => {
  beforeEach(() => resetThemeStore());
  afterEach(() => vi.useRealTimers());

  it('has no accessibility violations', async () => {
    const { container } = render(<JsonEditorPanel />);
    await expectNoA11yViolations(container);
  });

  it('shows the active theme as Power BI JSON', () => {
    render(<JsonEditorPanel />);
    expect((screen.getByLabelText(EDITOR) as HTMLTextAreaElement).value).toBe(themeToPowerBiJson(DEFAULT_THEME));
    expect(screen.getByRole('status')).toHaveTextContent('Valid Power BI Desktop theme JSON');
  });

  it('applies valid edits to the live theme once typing pauses, without adding undo steps', () => {
    vi.useFakeTimers();
    render(<JsonEditorPanel />);
    const editor = screen.getByLabelText(EDITOR);
    const edit = (primaryList: string[]) =>
      fireEvent.change(editor, {
        target: { value: JSON.stringify({ name: 'Live Edit', dataColors: primaryList, tableAccent: primaryList[0] }) },
      });

    edit(['#111111', '#222222']);
    edit(['#333333', '#444444']);
    edit(['#555555', '#666666']);
    // Debounced: nothing applied yet.
    expect(useThemeStore.getState().theme.name).toBe(DEFAULT_THEME.name);

    act(() => {
      vi.advanceTimersByTime(300);
    });
    const state = useThemeStore.getState();
    expect(state.theme.name).toBe('Live Edit');
    expect(state.theme.colors.dataColors.slice(0, 2)).toEqual(['#555555', '#666666']);
    expect(state.past).toHaveLength(0);
  });

  it('reports invalid JSON and leaves the theme untouched', () => {
    vi.useFakeTimers();
    render(<JsonEditorPanel />);
    fireEvent.change(screen.getByLabelText(EDITOR), { target: { value: '{ "dataColors": ' } });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByRole('status')).toHaveTextContent(/Syntax error/);
    expect(screen.getByLabelText(EDITOR)).toHaveAttribute('aria-invalid', 'true');
    expect(useThemeStore.getState().theme.name).toBe(DEFAULT_THEME.name);
  });

  it('flushes a pending edit when the panel unmounts', () => {
    vi.useFakeTimers();
    const { unmount } = render(<JsonEditorPanel />);
    fireEvent.change(screen.getByLabelText(EDITOR), {
      target: { value: JSON.stringify({ name: 'Flushed', dataColors: ['#111111', '#222222'] }) },
    });
    unmount();
    expect(useThemeStore.getState().theme.name).toBe('Flushed');
  });

  it('re-syncs with the theme when the editor loses focus', () => {
    vi.useFakeTimers();
    render(<JsonEditorPanel />);
    const editor = screen.getByLabelText(EDITOR) as HTMLTextAreaElement;
    fireEvent.change(editor, { target: { value: 'garbage' } });
    fireEvent.blur(editor);
    expect(editor.value).toBe(themeToPowerBiJson(useThemeStore.getState().theme));
  });

  it('follows theme changes made elsewhere while not editing', () => {
    render(<JsonEditorPanel />);
    act(() => {
      useThemeStore.getState().patchTheme((t) => {
        t.name = 'Changed Elsewhere';
        return t;
      });
    });
    expect((screen.getByLabelText(EDITOR) as HTMLTextAreaElement).value).toContain('Changed Elsewhere');
  });
});
