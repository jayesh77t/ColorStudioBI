import axe from 'axe-core';
import { expect } from 'vitest';

/**
 * Runs axe-core against a DOM subtree and fails with a readable list of violations.
 * `color-contrast` is skipped because jsdom does not compute layout or real styles;
 * contrast is covered by the color utility tests instead.
 */
export async function expectNoA11yViolations(container: Element): Promise<void> {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  });
  const summary = results.violations.map(
    (v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `  ${n.html}`).join('\n')}`
  );
  expect(summary, summary.join('\n\n')).toEqual([]);
}
