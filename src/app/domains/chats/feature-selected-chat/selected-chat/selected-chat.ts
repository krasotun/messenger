import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ProgressSpinner } from 'primeng/progressspinner';

import { ChatUsersPanel } from '../../ui/chat-users-panel/chat-users-panel';
import { SelectedChatHeader } from '../selected-chat-header/selected-chat-header';

import { ChatListStore } from '@domains/chats/data/chat-list-store';
import { ChatUser } from '@domains/chats/data/chat-user';
import { ChatUsersStore } from '@domains/chats/data/chat-users-store';
import { CurrentSessionStore } from '@domains/users';
import { LoadStatus, Nullable } from '@shared/types';

const parseChatId = (value: string): Nullable<number> => {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const id = Number(value);

  // Шлюз отправляет ID числом. После преобразования все значащие цифры должны сохраниться.
  return id > 0 && String(id) === value.replace(/^0+/, '') ? id : null;
};

const DELETE_CHAT_MESSAGE =
  "The chat and its messages disappear for every member. This can't be undone.";

// Кит подставляет сообщение подтверждения как HTML, а название чата и имя
// участника вводит пользователь: без экранирования они разметили бы диалог.
const escapeHtml = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

@Component({
  selector: 'app-selected-chat',
  imports: [SelectedChatHeader, ChatUsersPanel, ProgressSpinner],
  templateUrl: './selected-chat.html',
  styleUrl: './selected-chat.scss',
  providers: [ChatUsersStore],
})
export class SelectedChat {
  readonly chatId = input.required({
    transform: parseChatId,
  });

  private readonly _chatUsersStore = inject(ChatUsersStore);
  private readonly _chatListStore = inject(ChatListStore);
  private readonly _currentSessionStore = inject(CurrentSessionStore);
  private readonly _confirmationService = inject(ConfirmationService);
  private readonly _router = inject(Router);

  readonly membersOpen = signal(false);

  readonly currentUser = this._currentSessionStore.currentUser;

  readonly isChatListLoading = computed(() => {
    const status = this._chatListStore.status();

    return status === LoadStatus.Idle || status === LoadStatus.Loading;
  });

  readonly hasChatListError = computed(() => this._chatListStore.status() === LoadStatus.Error);

  readonly chat = computed(() => {
    const chatId = this.chatId();

    return this._chatListStore.chats().find((chat) => chat.id === chatId) ?? null;
  });

  readonly isChatUnavailable = computed(
    () =>
      this.chatId() === null ||
      (this._chatListStore.status() === LoadStatus.Loaded && this.chat() === null),
  );

  readonly isChatCreator = computed(() => {
    const chat = this.chat();
    const currentUser = this._currentSessionStore.currentUser();

    return !!chat && !!currentUser && chat.createdBy === currentUser.id;
  });

  readonly chatUsers = this._chatUsersStore.chatUsers;
  readonly errorMessage = this._chatUsersStore.errorMessage;

  constructor() {
    effect(() => {
      this._chatUsersStore.loadChatUsers(this.chatId());
    });

    effect(() => {
      if (this.isChatUnavailable()) {
        this.closeChatUsersPanel();
      }
    });

    this._chatListStore.chatDeletionFlow.succeeded$.pipe(takeUntilDestroyed()).subscribe(() => {
      this._router.navigateByUrl('/');
    });
  }

  protected toggleChatUsersPanel(): void {
    this.membersOpen.update((currentStatus) => !currentStatus);
  }

  protected closeChatUsersPanel(): void {
    this.membersOpen.set(false);
  }

  protected deleteChat(): void {
    const chat = this.chat();

    if (!chat) {
      return;
    }

    this._confirmationService.confirm({
      header: 'Delete chat',
      message: `Delete "${escapeHtml(chat.title)}"? ${DELETE_CHAT_MESSAGE}`,
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => this._chatListStore.deleteChat({ chatId: chat.id }),
    });
  }

  protected removeChatUser(chatUser: ChatUser): void {
    const chat = this.chat();

    if (!chat) {
      return;
    }

    this._confirmationService.confirm({
      header: 'Remove member',
      message: `Remove ${escapeHtml(chatUser.name)}? They leave "${escapeHtml(chat.title)}" and can be added back later.`,
      acceptLabel: 'Remove',
      rejectLabel: 'Cancel',
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => this._chatUsersStore.removeChatUser({ chatId: chat.id, userId: chatUser.id }),
    });
  }
}
