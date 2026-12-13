import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/a11y';
import { ColorPickerControl } from './ColorPickerControl';

const setup = (props: Partial<React.ComponentProps<typeof ColorPickerControl>> = {}) => {
  const onChange = vi.fn();
  const utils = render(
    <ColorPickerControl label="Primary" value="#F45D22" onChange={onChange} showFormats {...props} />
  );
  return { onChange, ...utils };
};

describe('ColorPickerControl', () => {
  it('has no accessibility violations in any format', async () => {
    const user = userEvent.setup();
    const { container } = setup();
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole('button', { name: /format: HEX/ }));
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole('button', { name: /format: RGB/ }));
    await expectNoA11yViolations(container);
  });

  it('commits a typed hex code on blur, normalizing shorthand', async () => {
    const user = userEvent.setup();
    const { onChange } = setup();
    const input = screen.getByLabelText('Primary hex code');
    await user.clear(input);
    await user.type(input, '#0af');
    await user.tab();
    expect(onChange).toHaveBeenCalledWith('#00AAFF');
  });

  it('commits on Enter', async () => {
    const user = userEvent.setup();
    const { onChange } = setup();
    const input = screen.getByLabelText('Primary hex code');
    await user.clear(input);
    await user.type(input, '112233{Enter}');
    expect(onChange).toHaveBeenCalledWith('#112233');
  });

  it('reverts invalid input without calling onChange', async () => {
    const user = userEvent.setup();
    const { onChange } = setup();
    const input = screen.getByLabelText('Primary hex code') as HTMLInputElement;
    await user.clear(input);
    await user.type(input, 'nonsense');
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('#F45D22');
  });

  it('follows external value changes', () => {
    const { rerender, onChange } = setup();
    rerender(<ColorPickerControl label="Primary" value="#00FF00" onChange={onChange} showFormats />);
    expect((screen.getByLabelText('Primary hex code') as HTMLInputElement).value).toBe('#00FF00');
  });

  it('edits RGB channels and clamps out-of-range values', async () => {
    const user = userEvent.setup();
    const { onChange } = setup({ value: '#000000' });
    await user.click(screen.getByRole('button', { name: /format: HEX/ }));
    // The value is controlled by the parent, so set the full value in one change event.
    fireEvent.change(screen.getByLabelText('Primary Red'), { target: { value: '999' } });
    expect(onChange).toHaveBeenLastCalledWith('#FF0000');
    fireEvent.change(screen.getByLabelText('Primary Green'), { target: { value: '-20' } });
    expect(onChange).toHaveBeenLastCalledWith('#000000');
  });

  it('offers reset only when the value differs from the default', async () => {
    const user = userEvent.setup();
    const { onChange, rerender } = setup({ defaultValue: '#000000' });
    await user.click(screen.getByRole('button', { name: 'Reset Primary to default' }));
    expect(onChange).toHaveBeenCalledWith('#000000');

    rerender(<ColorPickerControl label="Primary" value="#000000" defaultValue="#000000" onChange={onChange} />);
    expect(screen.queryByRole('button', { name: /Reset Primary/ })).not.toBeInTheDocument();
  });
});
