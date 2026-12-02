import test, { expect } from '@playwright/test';

const mockUser = {
  first_name: 'Unsaved',
  second_name: 'Changes',
  login: 'unsavedChanges',
  email: 'unsaved-changes@example.com',
  password: 'Password123',
  phone: '79999999999',
};

test.beforeEach(async ({ page, request }, testInfo) => {
  const user = {
    ...mockUser,
    login: `unsaved${testInfo.testId.slice(-12)}`,
    email: `${testInfo.testId.slice(-12)}@example.com`,
  };
  await request.post('http://localhost:3000/auth/signup', { data: user });
  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login: user.login, password: user.password },
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Avatar Unsaved' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page).toHaveURL('/settings/profile');
});

test('preserves profile changes on Stay and switches tabs on Leave', async ({ page }) => {
  await page.getByLabel('First name').fill('Changed');
  await page.getByRole('link', { name: 'Password', exact: true }).click();
  await expect(page.getByText('Unsaved changes', { exact: true })).toBeVisible();
  await expect(page.getByText('Leave this page? Your changes will be lost.')).toBeVisible();
  await page.getByRole('button', { name: 'Stay', exact: true }).click();
  await expect(page).toHaveURL('/settings/profile');
  await expect(page.getByLabel('First name')).toHaveValue('Changed');
  await page.getByRole('link', { name: 'Password', exact: true }).click();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page).toHaveURL('/settings/password');
});

test('confirms leaving through the header and preserves password on Stay', async ({ page }) => {
  await page.getByRole('link', { name: 'Password', exact: true }).click();
  await page.getByLabel('Old password', { exact: true }).fill('Unfinished');
  await page.getByRole('link', { name: 'Chats', exact: true }).click();
  await page.getByRole('button', { name: 'Stay', exact: true }).click();
  await expect(page).toHaveURL('/settings/password');
  await expect(page.getByLabel('Old password', { exact: true })).toHaveValue('Unfinished');
  await page.getByRole('link', { name: 'Chats', exact: true }).click();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page).toHaveURL('/');
});

test('confirms browser back and forward navigation', async ({ page }) => {
  await page.getByRole('link', { name: 'Password', exact: true }).click();
  await page.getByLabel('Old password', { exact: true }).fill('Unfinished');
  await page.goBack();
  await page.getByRole('button', { name: 'Stay', exact: true }).click();
  await expect(page).toHaveURL('/settings/password');
  await expect(page.getByLabel('Old password', { exact: true })).toHaveValue('Unfinished');
  await page.goBack();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page).toHaveURL('/settings/profile');
  await page.getByLabel('First name').fill('Changed');
  await page.goForward();
  await page.getByRole('button', { name: 'Stay', exact: true }).click();
  await expect(page).toHaveURL('/settings/profile');
  await expect(page.getByLabel('First name')).toHaveValue('Changed');
  await page.goForward();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page).toHaveURL('/settings/password');
});

test('leaves a saved profile without confirmation', async ({ page }) => {
  await page.getByLabel('First name').fill('Changed');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Profile updated successfully')).toBeVisible();
  await page.getByRole('link', { name: 'Password', exact: true }).click();
  await expect(page).toHaveURL('/settings/password');
  await expect(page.getByText('Unsaved changes', { exact: true })).toHaveCount(0);
});

test('logs out with unsaved changes without confirmation', async ({ page }) => {
  await page.getByLabel('First name').fill('Changed');
  await page.getByRole('button', { name: 'Avatar Unsaved' }).click();
  await page.getByRole('menuitem', { name: 'Logout' }).click();
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByText('Unsaved changes', { exact: true })).toHaveCount(0);
});
