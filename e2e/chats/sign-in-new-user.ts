import { APIRequestContext, Page } from '@playwright/test';

export const signInNewUser = async (page: Page, request: APIRequestContext, login: string) => {
  const password = 'mockPasswo@123rd';
  await request.post('http://localhost:3000/auth/signup', {
    data: {
      first_name: 'mockFirstName',
      second_name: 'mockSecondName',
      login,
      email: `${login}@email.email`,
      password,
      phone: '79999999999',
    },
  });

  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login, password },
  });
};
