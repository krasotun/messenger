import test, { expect } from '@playwright/test';

const mockUser = {
  first_name: 'First',
  second_name: 'Second',
  login: 'unsavedChangesScreenshot',
  email: 'unsaved-changes-screenshot@example.com',
  password: 'Password123',
  phone: '79999999999',
};

test('unsaved changes confirmation @visual', async ({ page, request }) => {
  await request.post('http://localhost:3000/auth/signup', { data: mockUser });
  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login: mockUser.login, password: mockUser.password },
  });
  await page.goto('/settings/password');
  await page.getByLabel('Old password', { exact: true }).fill('Password123');
  await page.getByRole('link', { name: 'Profile', exact: true }).click();
  await expect(page.getByText('Unsaved changes', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('alertdialog', { name: 'Unsaved changes', exact: true }),
  ).toHaveScreenshot('unsaved-changes-detail.png', {
    maxDiffPixels: 0,
  });
  await expect(page).toHaveScreenshot('unsaved-changes.png', { maxDiffPixels: 2000 });
});
