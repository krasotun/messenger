import { Component, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { form, FormField } from '@angular/forms/signals';
import { ButtonDirective } from 'primeng/button';
import { InputText } from 'primeng/inputtext';

import { createUserSearchState } from './user-search-state';
import { UserSearchStatus } from './user-search-status';

import { ChatUsersStore } from '@domains/chats/data/chat-users-store';
import { User, USER_GATEWAY } from '@domains/users';
import { createFormSubmitFlowState } from '@shared/submit-flow';
import { Nullable } from '@shared/types';
import { Avatar } from '@shared/ui/avatar/avatar';

const notStartedHint = 'Start typing a login';
const nobodyFoundHint = 'No users found';

@Component({
  selector: 'app-add-chat-user-panel',
  imports: [Avatar, ButtonDirective, InputText, FormField],
  templateUrl: './add-chat-user-panel.html',
  styleUrl: './add-chat-user-panel.scss',
})
export class AddChatUserPanel {
  readonly chatId = input.required<number>();

  readonly userAdded = output<void>();

  // Сравнение выключено: повторный ввод того же логина должен перезапустить
  // поиск, как это делал `valueChanges`, а сигнал равные значения глотает.
  private readonly _login = signal('', { equal: () => false });

  readonly loginField = form(this._login);

  private readonly _userGateway = inject(USER_GATEWAY);
  private readonly _chatUsersStore = inject(ChatUsersStore);

  private readonly _chatUserAdditionFlow = createFormSubmitFlowState();

  private readonly _userSearchState = createUserSearchState(
    this._userGateway,
    toObservable(this._login),
  );

  private readonly _searchResult = this._userSearchState.result;

  protected readonly foundUsers = computed<User[]>(() => {
    const result = this._searchResult();

    return result.status === UserSearchStatus.Found ? result.users : [];
  });

  protected readonly hintText = computed<Nullable<string>>(() => {
    switch (this._searchResult().status) {
      case UserSearchStatus.NotStarted:
        return notStartedHint;
      case UserSearchStatus.NobodyFound:
        return nobodyFoundHint;
      default:
        return null;
    }
  });

  constructor() {
    // Успешное добавление закрывает всю панель, а не только очищает список:
    // добавленный участник виден в шапке, отдельного сообщения об успехе нет.
    this._chatUserAdditionFlow.succeeded$.pipe(takeUntilDestroyed()).subscribe(() => {
      this.userAdded.emit();
    });
  }

  protected addUser(user: User): void {
    this._chatUsersStore.addChatUser(
      { chatId: this.chatId(), userId: user.id },
      this._chatUserAdditionFlow,
    );
  }
}
