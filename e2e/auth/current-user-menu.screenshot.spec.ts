import test, { expect } from '@playwright/test';

const mockUser = {
  first_name: 'mockFirstName',
  second_name: 'mockSecondName',
  login: 'mockCurrentUserMenuScreenshotLogin',
  email: 'mock-current-user-menu-screenshot@email.email',
  password: 'mockPasswo@123rd',
  phone: '79999999999',
};

test('current user menu @visual', async ({ page, request }) => {
  await request.post('http://localhost:3000/auth/signup', { data: mockUser });

  const { login, password } = mockUser;

  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login, password },
  });

  await page.goto('/');

  await page.getByRole('button', { name: `Avatar ${mockUser.first_name}` }).click();

  await expect(page.getByRole('menuitem', { name: 'Settings' })).toBeVisible();
  await expect(page.getByRole('menuitem')).toHaveCount(2);
  await expect(page.getByRole('menuitem', { name: 'Logout' })).toBeVisible();

  await expect(page.getByRole('menu')).toHaveScreenshot('settings-menu-detail.png', {
    maxDiffPixels: 0,
  });
  await expect(page).toHaveScreenshot('settings-user-menu.png', { maxDiffPixels: 2000 });
});
