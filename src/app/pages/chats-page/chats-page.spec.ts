import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen, within } from '@testing-library/angular/zoneless';
import { userEvent } from '@testing-library/user-event';
import { ConfirmationService } from 'primeng/api';
import { DialogService } from 'primeng/dynamicdialog';
import { of, Subject, throwError } from 'rxjs';

import { routes } from '../../app.routes';

import { ChatMocks } from '@domains/chats/testing';
import { CurrentSessionStore, USER_GATEWAY } from '@domains/users';
import { AUTH_GATEWAY, UserMocks } from '@domains/users/testing';
import { ApplicationError } from '@shared/errors';
import { NOTIFIER } from '@shared/notifications';
import { NotificationMocks } from '@shared/notifications/testing';

const chatMock = ChatMocks.chat({ title: 'Analytics Q3' });
const secondChatMock = ChatMocks.chat({ id: 2, title: 'Analytics Q4' });
const chatUserMock = ChatMocks.chatUser({ name: 'Johnny' });

describe('chats routing', () => {
  let chatGatewayMock: ReturnType<typeof ChatMocks.chatGateway>;

  const openChatWithPendingRequests = async () => {
    const chats = new Subject<(typeof chatMock)[]>();
    const users = new Subject<(typeof chatUserMock)[]>();
    chatGatewayMock.chats.mockReturnValue(chats);
    chatGatewayMock.chatUsers.mockReturnValue(users);

    const harness = await RouterTestingHarness.create('/1');
    harness.detectChanges();

    return { chats, users, harness };
  };

  const createSecondChat = async () => {
    const user = userEvent.setup();
    chatGatewayMock.createChat.mockReturnValue(of({ id: secondChatMock.id }));
    await user.click(screen.getByRole('button', { name: 'Create' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'New chat' }));
    await user.type(dialog.getByLabelText('Title'), secondChatMock.title);
    await user.click(dialog.getByRole('button', { name: 'Create' }));
  };

  beforeEach(async () => {
    // Граница pages разрешает импорт из data только динамически.
    const { CHAT_GATEWAY } = await import('@domains/chats/data/chat-gateway');

    chatGatewayMock = ChatMocks.chatGateway();
    chatGatewayMock.chats.mockReturnValue(of([chatMock]));
    chatGatewayMock.chatUsers.mockReturnValue(of([]));

    const authGateway = UserMocks.authGateway();
    authGateway.currentSession.mockReturnValue(of(UserMocks.authenticatedSession()));

    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        {
          provide: CHAT_GATEWAY,
          useValue: chatGatewayMock,
        },
        {
          provide: NOTIFIER,
          useValue: NotificationMocks.notifier(),
        },
        { provide: AUTH_GATEWAY, useValue: authGateway },
        { provide: USER_GATEWAY, useValue: UserMocks.userGateway() },
        ConfirmationService,
        DialogService,
      ],
    });
    TestBed.inject(CurrentSessionStore).restoreCurrentSession().subscribe();
  });

  describe('when no chat is selected', () => {
    it('should explain that no chat is selected', async () => {
      const harness = await RouterTestingHarness.create('/');
      harness.detectChanges();

      expect(
        within(harness.routeNativeElement as HTMLElement).getByText('Select a chat to see it here'),
      ).toBeInTheDocument();
    });
  });

  it.each(['/abc', '/0', '/-1', '/1.5', '/1e0', '/abc;chatId=1', '/9007199254740993'])(
    'rejects %s without waiting for the list or requesting chat users',
    async (url) => {
      const chats = new Subject<(typeof chatMock)[]>();
      chatGatewayMock.chats.mockReturnValue(chats);

      const harness = await RouterTestingHarness.create(url);
      harness.detectChanges();

      expect(screen.getByText('Chat unavailable')).toBeInTheDocument();
      expect(screen.getByText('Select another chat or create a new one')).toBeInTheDocument();
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
      expect(chatGatewayMock.chatUsers).not.toHaveBeenCalled();

      chats.error(new ApplicationError('Network error'));
      harness.detectChanges();

      expect(screen.getByText('Chat unavailable')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled();
      expect(chatGatewayMock.chatUsers).not.toHaveBeenCalled();
      expect(TestBed.inject(Router).url).toBe(url);
    },
  );

  it.each(['/01', '/1', '/1;chatId=2'])('opens chat 1 at %s', async (url) => {
    const harness = await RouterTestingHarness.create(url);
    harness.detectChanges();

    expect(chatGatewayMock.chatUsers).toHaveBeenCalledWith(1);
    expect(screen.getByRole('button', { name: 'Members' })).toBeInTheDocument();
    expect(screen.getAllByText(chatMock.title)).toHaveLength(2);
    expect(TestBed.inject(Router).url).toBe(url);
  });

  it('opens an exactly representable chat ID above the safe integer range', async () => {
    const chatId = 9007199254740992;
    chatGatewayMock.chats.mockReturnValue(of([ChatMocks.chat({ id: chatId })]));

    const harness = await RouterTestingHarness.create('/9007199254740992');
    harness.detectChanges();

    expect(chatGatewayMock.chatUsers).toHaveBeenCalledWith(chatId);
    expect(screen.getByRole('button', { name: 'Members' })).toBeInTheDocument();
  });

  it.each([
    { url: '/1e0', requests: 0 },
    { url: '/999', requests: 1 },
  ])('lets the user select another chat from $url', async ({ url, requests }) => {
    const user = userEvent.setup();
    const harness = await RouterTestingHarness.create(url);
    harness.detectChanges();

    expect(screen.getByText('Chat unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Members' })).not.toBeInTheDocument();
    expect(chatGatewayMock.chatUsers).toHaveBeenCalledTimes(requests);

    await user.click(screen.getByText(chatMock.title));

    expect(await screen.findByRole('button', { name: 'Members' })).toBeInTheDocument();
    expect(TestBed.inject(Router).url).toBe('/1');
  });

  it.each([
    { list: 'empty', chats: [], users: 'succeeded' },
    { list: 'empty', chats: [], users: 'failed' },
    { list: 'non-empty', chats: [chatMock], users: 'succeeded' },
    { list: 'non-empty', chats: [chatMock], users: 'failed' },
  ])(
    'shows an unavailable chat when the list is $list and loading users has $users',
    async ({ chats, users }) => {
      const list = new Subject<(typeof chatMock)[]>();
      chatGatewayMock.chats.mockReturnValue(list);
      chatGatewayMock.chatUsers.mockReturnValue(
        users === 'succeeded'
          ? of([chatUserMock])
          : throwError(() => new ApplicationError('Access denied')),
      );

      const harness = await RouterTestingHarness.create('/999');
      harness.detectChanges();

      expect(chatGatewayMock.chatUsers).toHaveBeenCalledWith(999);
      expect(screen.getByRole('progressbar', { name: 'Loading chat' })).toBeInTheDocument();

      list.next(chats);
      harness.detectChanges();

      expect(screen.getByText('Chat unavailable')).toBeInTheDocument();
      expect(screen.getByText('Select another chat or create a new one')).toBeInTheDocument();
      expect(screen.queryByText('Failed to load chat')).not.toBeInTheDocument();
      expect(screen.queryByText('Access denied')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Members' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled();
      expect(TestBed.inject(Router).url).toBe('/999');
    },
  );

  it('shows the header as soon as the list arrives, before chat users', async () => {
    const { chats, users, harness } = await openChatWithPendingRequests();

    expect(chatGatewayMock.chatUsers).toHaveBeenCalledWith(1);
    expect(screen.getByRole('progressbar', { name: 'Loading chat' })).toBeInTheDocument();

    chats.next([chatMock]);
    harness.detectChanges();

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Members' })).toBeInTheDocument();

    users.next([chatUserMock]);
    harness.detectChanges();

    expect(screen.getByRole('img', { name: 'Avatar Johnny' })).toBeInTheDocument();
  });

  describe('when returning to the address of a selected chat', () => {
    it('should select the same chat again', async () => {
      const harness = await RouterTestingHarness.create('/1');
      harness.detectChanges();

      await harness.navigateByUrl('/');
      harness.detectChanges();

      await harness.navigateByUrl('/1');
      harness.detectChanges();

      // Название чата есть и в списке слева: шапку выбранного чата выдает ее кнопка.
      expect(screen.getByRole('button', { name: 'Members' })).toBeInTheDocument();
    });
  });

  it('waits for the list before showing an early error loading chat users', async () => {
    const chats = new Subject<(typeof chatMock)[]>();
    chatGatewayMock.chats.mockReturnValue(chats);
    chatGatewayMock.chatUsers.mockReturnValue(
      throwError(() => new ApplicationError('Access denied')),
    );

    const harness = await RouterTestingHarness.create('/1');
    harness.detectChanges();

    expect(chatGatewayMock.chatUsers).toHaveBeenCalledWith(1);
    expect(screen.getByRole('progressbar', { name: 'Loading chat' })).toBeInTheDocument();
    expect(screen.queryByText('Failed to load chat')).not.toBeInTheDocument();
    expect(screen.queryByText('Access denied')).not.toBeInTheDocument();

    chats.next([chatMock]);
    harness.detectChanges();

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByText('Failed to load chat')).toBeInTheDocument();
    expect(screen.getByText('Access denied')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled();
  });

  it.each(['before', 'after'])(
    'prioritizes the list failure when chat users fail %s the list',
    async (order) => {
      const { chats, users, harness } = await openChatWithPendingRequests();
      expect(chatGatewayMock.chatUsers).toHaveBeenCalledWith(1);

      if (order === 'before') {
        users.error(new ApplicationError('Access denied'));
        harness.detectChanges();
      }

      chats.error(new ApplicationError('Network unavailable'));
      harness.detectChanges();
      expect(screen.getByText('Couldn’t load chats')).toBeInTheDocument();

      if (order === 'after') {
        users.error(new ApplicationError('Access denied'));
        harness.detectChanges();
      }

      expect(screen.getByText('Couldn’t load chats')).toBeInTheDocument();
      expect(screen.getByText('Try again from the chat list')).toBeInTheDocument();
      expect(screen.queryByText('Failed to load chat')).not.toBeInTheDocument();
      expect(screen.queryByText('Access denied')).not.toBeInTheDocument();
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Retry' })).toBeEnabled();
    },
  );

  it('lets the user retry list failures and restores the chat at the same address', async () => {
    const user = userEvent.setup();
    const retry = new Subject<(typeof chatMock)[]>();
    const nextRetry = new Subject<(typeof chatMock)[]>();
    chatGatewayMock.chats
      .mockReturnValueOnce(throwError(() => new ApplicationError('Network unavailable')))
      .mockReturnValueOnce(retry)
      .mockReturnValueOnce(nextRetry);
    chatGatewayMock.chatUsers.mockReturnValue(of([chatUserMock]));

    const harness = await RouterTestingHarness.create('/1');
    harness.detectChanges();

    expect(screen.getByText('Failed to load chats')).toBeInTheDocument();
    expect(screen.getByText('Network unavailable')).toBeInTheDocument();
    expect(screen.getByText('Couldn’t load chats')).toBeInTheDocument();
    expect(screen.getByText('Try again from the chat list')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Members' })).not.toBeInTheDocument();
    expect(TestBed.inject(Router).url).toBe('/1');

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(screen.getByRole('progressbar', { name: 'Loading chat' })).toBeInTheDocument();
    expect(screen.queryByText('Couldn’t load chats')).not.toBeInTheDocument();
    expect(screen.queryByText('Try again from the chat list')).not.toBeInTheDocument();
    expect(TestBed.inject(Router).url).toBe('/1');

    retry.error(new ApplicationError('Still offline'));
    harness.detectChanges();

    expect(screen.getByText('Still offline')).toBeInTheDocument();
    expect(screen.getByText('Couldn’t load chats')).toBeInTheDocument();
    expect(screen.getByText('Try again from the chat list')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(screen.getByRole('progressbar', { name: 'Loading chat' })).toBeInTheDocument();
    nextRetry.next([chatMock]);
    harness.detectChanges();

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Members' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Avatar Johnny' })).toBeInTheDocument();
    expect(TestBed.inject(Router).url).toBe('/1');
  });

  it('restores the selected chat after creating another chat and reloading the list', async () => {
    const chats = new Subject<(typeof chatMock)[]>();
    const harness = await RouterTestingHarness.create('/1');
    harness.detectChanges();
    expect(screen.getByRole('button', { name: 'Members' })).toBeInTheDocument();

    chatGatewayMock.chats.mockReturnValue(chats);
    await createSecondChat();

    expect(screen.getByRole('progressbar', { name: 'Loading chat' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Members' })).not.toBeInTheDocument();
    expect(TestBed.inject(Router).url).toBe('/1');

    chats.next([secondChatMock, chatMock]);
    harness.detectChanges();

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Members' })).toBeInTheDocument();
    // Название видно и в списке, и в шапке выбранного чата.
    expect(screen.getAllByText(chatMock.title)).toHaveLength(2);
    expect(TestBed.inject(Router).url).toBe('/1');
  });

  it.each([
    { result: 'success', order: 'before' },
    { result: 'error', order: 'before' },
    { result: 'success', order: 'after' },
    { result: 'error', order: 'after' },
  ])(
    'ignores the initial list $result arriving $order the reload after chat creation',
    async ({ result, order }) => {
      const { chats, harness } = await openChatWithPendingRequests();
      const reload = new Subject<(typeof chatMock)[]>();
      chatGatewayMock.chats.mockReturnValue(reload);
      await createSecondChat();

      const finishInitialRequest = () => {
        if (result === 'success') {
          chats.next([]);
        } else {
          chats.error(new ApplicationError('Network unavailable'));
        }
        harness.detectChanges();
      };

      if (order === 'before') {
        finishInitialRequest();
        expect(screen.getByRole('progressbar', { name: 'Loading chat' })).toBeInTheDocument();
        expect(screen.queryByText('No chats yet')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
      }

      reload.next([chatMock, secondChatMock]);
      harness.detectChanges();

      if (order === 'after') {
        finishInitialRequest();
      }

      expect(screen.getByText(secondChatMock.title)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Members' })).toBeInTheDocument();
    },
  );

  it.each(['success', 'error'])('ignores a late %s from the previous chat', async (result) => {
    const user = userEvent.setup();
    const users = new Subject<(typeof chatUserMock)[]>();
    const secondChatUser = ChatMocks.chatUser({ id: 2, name: 'Billie' });
    chatGatewayMock.chats.mockReturnValue(of([chatMock, secondChatMock]));
    chatGatewayMock.chatUsers.mockImplementation((id) =>
      id === chatMock.id ? users : of([secondChatUser]),
    );

    const harness = await RouterTestingHarness.create('/1');
    harness.detectChanges();
    expect(chatGatewayMock.chatUsers).toHaveBeenCalledWith(1);
    await user.click(screen.getByRole('button', { name: 'Members' }));

    await harness.navigateByUrl('/2');
    harness.detectChanges();
    expect(screen.getByText('Billie')).toBeInTheDocument();

    if (result === 'success') {
      users.next([chatUserMock]);
    } else {
      users.error(new ApplicationError('Access denied'));
    }
    harness.detectChanges();

    expect(screen.queryByText('Access denied')).not.toBeInTheDocument();
    expect(screen.queryByText('Johnny')).not.toBeInTheDocument();
    expect(screen.getByText('Billie')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close members' }));
    expect(screen.getByRole('img', { name: 'Avatar Billie' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Avatar Johnny' })).not.toBeInTheDocument();
  });
});
