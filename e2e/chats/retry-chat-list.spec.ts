import test, { expect } from '@playwright/test';

const chatCreator = {
  first_name: 'mockFirstName',
  second_name: 'mockSecondName',
  login: 'mockRetryChatListLogin',
  email: 'mock-retry-chat-list@email.email',
  password: 'mockPasswo@123rd',
  phone: '79999999999',
};

test('retries the chat list and opens the selected chat without changing its address', async ({
  page,
  request,
}) => {
  await request.post('http://localhost:3000/auth/signup', { data: chatCreator });
  const { login, password } = chatCreator;
  await page.context().request.post('http://localhost:3000/auth/signin', {
    data: { login, password },
  });

  const title = 'Chat after retry';
  const chat = await page.context().request.post('http://localhost:3000/chats', {
    data: { title },
  });
  const { id } = (await chat.json()) as { id: number };
  const address = `/${id}`;

  await page.route(
    '**/chats',
    (route) => route.fulfill({ status: 500, json: { reason: 'Network unavailable' } }),
    { times: 1 },
  );
  await page.goto(address);

  const list = page.locator('app-chat-list');
  const selectedChat = page.locator('app-selected-chat');
  await expect(list.getByText('Network unavailable')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(1);
  await expect(selectedChat.getByText('Couldn’t load chats')).toBeVisible();
  await expect(selectedChat.getByText('Try again from the chat list')).toBeVisible();
  await expect(page).toHaveURL(address);

  let releaseList!: () => void;
  const listReleased = new Promise<void>((resolve) => (releaseList = resolve));
  await page.route('**/chats', async (route) => {
    await listReleased;
    await route.continue();
  });
  await list.getByRole('button', { name: 'Retry' }).click();

  const spinner = selectedChat.getByRole('progressbar', { name: 'Loading chat' });
  await expect(spinner).toBeVisible();
  await expect(selectedChat.getByText(title)).toBeHidden();
  await expect(page).toHaveURL(address);

  releaseList();
  await expect(selectedChat.getByText(title)).toBeVisible();
  await expect(selectedChat.getByRole('button', { name: 'Members' })).toBeVisible();
  await expect(spinner).toBeHidden();
  await expect(page).toHaveURL(address);
});
