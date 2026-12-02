import test, { expect } from '@playwright/test';

const mockUser = {
  first_name: 'mockFirstName',
  second_name: 'mockSecondName',
  login: 'mockChangePasswordLogin',
  email: 'mock-change-password@email.email',
  password: 'mockPasswo@123rd',
  phone: '79999999999',
};

const newPassword = 'newMockPasswo@123rd';

const openChangePasswordForm = async (page: import('@playwright/test').Page) => {
  await page.getByRole('button', { name: `Avatar ${mockUser.first_name}` }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('link', { name: 'Password', exact: true }).click();
};

test('changes the password and keeps the user in the application', async ({ page, request }) => {
  await request.post('http://localhost:3000/auth/signup', { data: mockUser });

  const { login, password } = mockUser;

  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login, password },
  });

  await page.goto('/');

  await openChangePasswordForm(page);

  await page.getByRole('textbox', { name: 'Old password' }).fill(password);
  await page.getByRole('textbox', { name: 'New password', exact: true }).fill(newPassword);
  await page.getByRole('textbox', { name: 'Repeat new password' }).fill(newPassword);

  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page).toHaveURL(/\/settings\/password$/);
  await expect(page.getByRole('textbox', { name: 'Old password' })).toHaveValue('');
  await expect(page.getByRole('textbox', { name: 'New password', exact: true })).toHaveValue('');
  await expect(page.getByRole('textbox', { name: 'Repeat new password' })).toHaveValue('');

  await expect(page.getByRole('button', { name: `Avatar ${mockUser.first_name}` })).toBeVisible();

  const signInWithOldPassword = await request.post('http://localhost:3000/auth/signin', {
    data: { login, password },
  });

  expect(signInWithOldPassword.status()).toBe(400);

  const signInWithNewPassword = await request.post('http://localhost:3000/auth/signin', {
    data: { login, password: newPassword },
  });

  expect(signInWithNewPassword.ok()).toBe(true);
});

test('keeps the form open with an error when the old password is wrong', async ({
  page,
  request,
}) => {
  const rejectedUser = {
    ...mockUser,
    login: 'mockRejectedChangePasswordLogin',
    email: 'mock-rejected-change-password@email.email',
  };

  await request.post('http://localhost:3000/auth/signup', { data: rejectedUser });

  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login: rejectedUser.login, password: rejectedUser.password },
  });

  await page.goto('/');

  await page.getByRole('button', { name: `Avatar ${rejectedUser.first_name}` }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('link', { name: 'Password', exact: true }).click();

  await page.getByRole('textbox', { name: 'Old password' }).fill('wrongOldPassword');
  await page.getByRole('textbox', { name: 'New password', exact: true }).fill(newPassword);
  await page.getByRole('textbox', { name: 'Repeat new password' }).fill(newPassword);

  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByText('Failed to change password')).toBeVisible();
  await expect(page.getByText('Password is incorrect')).toBeVisible();

  await expect(page).toHaveURL(/\/settings\/password$/);
  await expect(page.getByRole('textbox', { name: 'Old password' })).toHaveValue('wrongOldPassword');
});

test('opens the password address with only session restoration and no profile request', async ({
  page,
  request,
}) => {
  const user = { ...mockUser, login: 'directPasswordLogin', email: 'direct-password@email.email' };
  await request.post('http://localhost:3000/auth/signup', { data: user });
  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login: user.login, password: user.password },
  });
  let currentUserRequests = 0;
  await page.route('**/auth/user', async (route) => {
    currentUserRequests++;
    if (currentUserRequests === 1) {
      await route.continue();
    } else {
      await route.fulfill({ status: 500, json: { reason: 'Profile unavailable' } });
    }
  });
  await page.goto('/settings/password');
  await expect(page).toHaveURL('/settings/password');
  await expect(page.getByLabel('Old password')).toBeVisible();
  await expect(page.getByLabel('Repeat new password')).toBeDisabled();
  expect(currentUserRequests).toBe(1);
  await expect(page.getByText('Failed to load profile')).toHaveCount(0);
});
