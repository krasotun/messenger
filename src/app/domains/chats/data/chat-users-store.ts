import { computed, inject, Injectable, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, Observable, Subject, switchMap, tap } from 'rxjs';

import {
  AddChatUserInput,
  CHAT_GATEWAY,
  RemoveChatUserInput,
} from '@domains/chats/data/chat-gateway';
import { ChatUser } from '@domains/chats/data/chat-user';
import { ApplicationError } from '@shared/errors';
import { NOTIFIER } from '@shared/notifications';
import { createActionFlowState, createFormSubmitFlowState } from '@shared/submit-flow';
import { LoadStatus, Nullable } from '@shared/types';

type ChatUsersState =
  | { status: LoadStatus.Idle; chatId?: null }
  | { status: LoadStatus.Loading; chatId: number }
  | { status: LoadStatus.Loaded; chatId: number; chatUsers: ChatUser[] }
  | { status: LoadStatus.Error; chatId: number; errorMessage: string };

@Injectable()
export class ChatUsersStore {
  private readonly _chatGateway = inject(CHAT_GATEWAY);
  private readonly _notifier = inject(NOTIFIER);

  private readonly _chatUserAdditionFlow = createFormSubmitFlowState();

  readonly chatUserAdditionFlow = {
    isSubmitting: this._chatUserAdditionFlow.isSubmitting,
    succeeded$: this._chatUserAdditionFlow.succeeded$,
  };

  private readonly _chatUserRemovalFlow = createActionFlowState();

  readonly chatUserRemovalFlow = {
    succeeded$: this._chatUserRemovalFlow.succeeded$,
  };

  private readonly _requestedChatId$ = new Subject<Nullable<number>>();

  private readonly _state = signal<ChatUsersState>({ status: LoadStatus.Idle });

  readonly status = computed(() => this._state().status);

  readonly chatUsers = computed(() => {
    const state = this._state();

    return state.status === LoadStatus.Loaded ? state.chatUsers : [];
  });

  readonly errorMessage = computed(() => {
    const state = this._state();

    return state.status === LoadStatus.Error ? state.errorMessage : null;
  });

  constructor() {
    this._requestedChatId$
      .pipe(
        switchMap((chatId) => (chatId === null ? EMPTY : this._requestChatUsers(chatId))),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  addChatUser(addChatUserInput: AddChatUserInput): void {
    this._chatUserAdditionFlow.startSubmitting();

    this._chatGateway.addChatUser(addChatUserInput).subscribe({
      next: () => {
        if (!this._isChatStillSelected(addChatUserInput.chatId)) {
          return;
        }

        this.loadChatUsers(addChatUserInput.chatId);
        this._chatUserAdditionFlow.markSuccess();
      },
      error: ({ message }: ApplicationError) => {
        if (!this._isChatStillSelected(addChatUserInput.chatId)) {
          return;
        }

        this._chatUserAdditionFlow.markError();
        this._notifier.error('Failed to add chat user', message);
      },
    });
  }

  removeChatUser(removeChatUserInput: RemoveChatUserInput): void {
    this._chatGateway.removeChatUser(removeChatUserInput).subscribe({
      next: () => {
        if (!this._isChatStillSelected(removeChatUserInput.chatId)) {
          return;
        }

        this.loadChatUsers(removeChatUserInput.chatId);
        this._chatUserRemovalFlow.markSuccess();
        this._notifier.success('Remove member', 'Member removed');
      },
      error: ({ message }: ApplicationError) => {
        if (this._isChatStillSelected(removeChatUserInput.chatId)) {
          this._notifier.error('Failed to remove member', message);
        }
      },
    });
  }

  loadChatUsers(chatId: Nullable<number>): void {
    if (untracked(this._state).chatId !== chatId) {
      // При смене чата завершаем отправку без события успеха для новой панели.
      this._chatUserAdditionFlow.markError();
    }

    this._state.set(
      chatId === null
        ? { status: LoadStatus.Idle, chatId }
        : { status: LoadStatus.Loading, chatId },
    );

    this._requestedChatId$.next(chatId);
  }

  private _isChatStillSelected(chatId: number): boolean {
    const state = this._state();

    // До первого чтения ID не задан, а null означает переход на некорректный адрес.
    return state.chatId === undefined || state.chatId === chatId;
  }

  private _requestChatUsers(chatId: number): Observable<ChatUser[]> {
    return this._chatGateway.chatUsers(chatId).pipe(
      tap({
        next: (chatUsers) => {
          this._state.set({ status: LoadStatus.Loaded, chatId, chatUsers });
        },
        error: ({ message }: ApplicationError) => {
          this._state.set({ status: LoadStatus.Error, chatId, errorMessage: message });
        },
      }),
      catchError(() => EMPTY),
    );
  }
}
