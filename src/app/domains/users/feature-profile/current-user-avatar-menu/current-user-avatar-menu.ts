import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { Menu } from 'primeng/menu';

import { CurrentSessionStore } from '../../data/current-session-store';
import { CurrentUser } from '../../data/current-user';

import { Nullable } from '@shared/types';
import { Avatar } from '@shared/ui/avatar/avatar';

interface CurrentUserAvatarView {
  imageUrl: Nullable<string>;
  label: string;
  name: string;
}

@Component({
  selector: 'app-current-user-avatar-menu',
  imports: [Avatar, Menu],
  templateUrl: './current-user-avatar-menu.html',
  styleUrl: './current-user-avatar-menu.scss',
})
export class CurrentUserAvatarMenu {
  private readonly _currentSessionStore = inject(CurrentSessionStore);
  private readonly _router = inject(Router);

  protected readonly menuItems: MenuItem[] = [
    { label: 'Settings', routerLink: '/settings' },
    { label: 'Logout', command: () => this._logout() },
  ];

  readonly currentUserAvatarView = computed<Nullable<CurrentUserAvatarView>>(() => {
    const currentUser = this._currentSessionStore.currentUser();

    return currentUser ? this._toAvatarView(currentUser) : null;
  });

  private _logout(): void {
    this._currentSessionStore.logout().subscribe({
      next: () => {
        this._router.navigateByUrl('/sign-in');
      },
      error: () => {
        this._router.navigateByUrl('/sign-in');
      },
    });
  }

  private _getUserName(currentUser: CurrentUser): string {
    return (
      currentUser.displayName ||
      currentUser.firstName ||
      currentUser.login ||
      currentUser.email
    ).trim();
  }

  private _toAvatarView(currentUser: CurrentUser): CurrentUserAvatarView {
    const userName = this._getUserName(currentUser);

    return {
      imageUrl: currentUser.avatar,
      label: `Avatar ${userName}`,
      name: userName,
    };
  }
}
