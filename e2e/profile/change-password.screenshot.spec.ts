import test, { expect } from '@playwright/test';

const mockUser = {
  first_name: 'mockFirstName',
  second_name: 'mockSecondName',
  login: 'mockChangePasswordModalScreenshotLogin',
  email: 'mock-change-password-modal-screenshot@email.email',
  password: 'mockPasswo@123rd',
  phone: '79999999999',
};

test('settings password tab @visual', async ({ page, request }) => {
  await request.post('http://localhost:3000/auth/signup', { data: mockUser });

  const { login, password } = mockUser;

  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login, password },
  });

  await page.goto('/settings/password');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Old password' })).toHaveValue('');
  await expect(page).toHaveScreenshot('settings-password-tab.png', { maxDiffPixels: 2000 });
});
