import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl } from './SegmentedControl';

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma', ariaLabel: 'Gamma option' },
];

describe('SegmentedControl', () => {
  it('exposes a labelled group with the active option pressed', () => {
    render(<SegmentedControl label="Greek letter" options={OPTIONS} value="b" onChange={() => {}} />);
    expect(screen.getByRole('group', { name: 'Greek letter' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Beta' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Alpha' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('calls onChange with the option value', async () => {
    const onChange = vi.fn();
    render(<SegmentedControl label="x" options={OPTIONS} value="a" onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Beta' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('supports keyboard activation', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<SegmentedControl label="x" options={OPTIONS} value="a" onChange={onChange} />);
    await user.tab();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('uses ariaLabel for icon-only options and supports non-string values', async () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl
        label="Mode"
        options={[
          { value: false, label: 'Off' },
          { value: true, label: 'On', ariaLabel: 'Turn on' },
        ]}
        value={false}
        onChange={onChange}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Turn on' }));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
