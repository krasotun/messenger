import test, { expect } from '@playwright/test';

const mockUser = {
  first_name: 'mockFirstName',
  second_name: 'mockSecondName',
  login: 'mockUpdateProfileLogin',
  email: 'mock-update-profile@email.email',
  password: 'mockPasswo@123rd',
  phone: '79999999999',
};

const updatedFirstName = 'updatedFirstName';

test('shows updated profile data without page reload', async ({ page, request }) => {
  await request.post('http://localhost:3000/auth/signup', { data: mockUser });

  const { login, password } = mockUser;

  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login, password },
  });

  await page.goto('/');

  await page.getByRole('button', { name: `Avatar ${mockUser.first_name}` }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();

  await page.getByRole('textbox', { name: 'First name' }).fill(updatedFirstName);

  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page).toHaveURL('/settings/profile');
  await expect(page.getByLabel('First name')).toHaveValue(updatedFirstName);

  await expect(page.getByRole('button', { name: `Avatar ${updatedFirstName}` })).toBeVisible();

  await expect(page.getByText('Profile updated successfully')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled();
});

test('keeps entered values and shows an error when the backend rejects saving', async ({
  page,
  request,
}) => {
  const takenLoginUser = { ...mockUser, login: 'mockTakenLogin', email: 'mock-taken@email.email' };

  await request.post('http://localhost:3000/auth/signup', { data: takenLoginUser });

  const rejectedUser = {
    ...mockUser,
    login: 'mockRejectedUpdateLogin',
    email: 'mock-rejected-update@email.email',
  };

  await request.post('http://localhost:3000/auth/signup', { data: rejectedUser });

  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login: rejectedUser.login, password: rejectedUser.password },
  });

  await page.goto('/');

  await page.getByRole('button', { name: `Avatar ${rejectedUser.first_name}` }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();

  await page.getByRole('textbox', { name: 'Login' }).fill(takenLoginUser.login);

  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByText('Failed to update profile')).toBeVisible();
  await expect(page.getByText('Login already exists')).toBeVisible();

  await expect(page.getByRole('textbox', { name: 'Login' })).toHaveValue(takenLoginUser.login);
});

for (const status of [401, 500]) {
  test(`cancels profile navigation on ${status}`, async ({ page, request }) => {
    const user = { ...mockUser, login: `profileLoad${status}`, email: `load${status}@email.email` };
    await request.post('http://localhost:3000/auth/signup', { data: user });
    await page.context().request.post('http://localhost:3000/auth/signin', {
      data: { login: user.login, password: user.password },
    });
    await page.goto('/');
    await expect(page.getByText('No chats yet')).toBeVisible();
    await page.route('**/auth/user', (route) =>
      route.fulfill({ status, json: { reason: 'Profile unavailable' } }),
    );
    await page.getByRole('button', { name: `Avatar ${user.first_name}` }).click();
    await page.getByRole('menuitem', { name: 'Settings' }).click();
    if (status === 401) {
      await expect(page).toHaveURL('/sign-in');
      await expect(page.getByText('Session expired', { exact: true })).toHaveCount(1);
      await expect(page.getByText('Failed to load profile')).toHaveCount(0);
    } else {
      await expect(page.getByText('Failed to load profile')).toBeVisible();
      await expect(page).toHaveURL('/');
    }
    await expect(page.getByLabel('First name')).toHaveCount(0);
  });
}
