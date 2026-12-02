const assert = require('node:assert/strict');
const { test } = require('node:test');
const { ESLint } = require('eslint');

const eslint = new ESLint();
const cases = [
  ['document.querySelector("input");', true],
  ['document.querySelectorAll("input");', true],
  ['document["querySelector"]("input");', true],
  ['fireEvent.change(input);', true],
  ['fireEvent.click(button);', true],
  ['fireEvent.submit(form);', false],
  ['fireEvent.error(image);', false],
  ['screen.getByRole("button");', false],
  ['const title = "\u0420\u0443\u0441\u0441\u043a\u0438\u0439";', true],
];

for (const [code, restricted] of cases) {
  test(`component spec restrictions: case ${cases.findIndex((entry) => entry[0] === code) + 1}`, async () => {
    const [result] = await eslint.lintText(code, { filePath: 'src/test-guardrails.spec.ts' });
    assert.equal(
      result.messages.some(({ ruleId }) => ruleId === 'no-restricted-syntax'),
      restricted,
    );
  });
}

test('harnesses can access the DOM', async () => {
  const [result] = await eslint.lintText('document.querySelector("input");', {
    filePath: 'src/app/domains/users/testing/test-harness.ts',
  });
  assert.equal(
    result.messages.some(({ ruleId }) => ruleId === 'no-restricted-syntax'),
    false,
  );
});
