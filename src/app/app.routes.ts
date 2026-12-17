import { Routes } from '@angular/router';

import { authenticatedOnlyGuard } from '@core/routing/authenticated-only.guard';
import { chatIdResolver } from '@core/routing/chat-id.resolver';
import { currentUserResolver } from '@core/routing/current-user.resolver';
import { guestOnlyGuard } from '@core/routing/guest-only.guard';
import { unsavedChangesGuard } from '@core/routing/unsaved-changes.guard';

export const routes: Routes = [
  {
    path: 'sign-in',
    canActivate: [guestOnlyGuard],
    loadComponent: () =>
      import('@domains/users/feature-sign-in/sign-in-page/sign-in-page').then((m) => m.SignInPage),
  },
  {
    path: 'sign-up',
    canActivate: [guestOnlyGuard],
    loadComponent: () =>
      import('@domains/users/feature-sign-up/sign-up-page/sign-up-page').then((m) => m.SignUpPage),
  },
  {
    path: '',
    canActivate: [authenticatedOnlyGuard],
    loadComponent: () =>
      import('./core/layouts/authenticated-shell/authenticated-shell').then(
        (m) => m.AuthenticatedShell,
      ),
    children: [
      {
        path: 'settings',
        loadComponent: () =>
          import('@domains/users/feature-settings/settings-page/settings-page').then(
            (m) => m.SettingsPage,
          ),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'profile' },
          {
            path: 'profile',
            canDeactivate: [unsavedChangesGuard],
            resolve: { currentUser: currentUserResolver },
            loadComponent: () =>
              import('@domains/users/feature-settings/settings-profile-page/settings-profile-page').then(
                (m) => m.SettingsProfilePage,
              ),
          },
          {
            path: 'password',
            canDeactivate: [unsavedChangesGuard],
            loadComponent: () =>
              import('@domains/users/feature-settings/settings-password-page/settings-password-page').then(
                (m) => m.SettingsPasswordPage,
              ),
          },
        ],
      },
      {
        path: '',
        loadComponent: () => import('./pages/chats-page/chats-page').then((m) => m.ChatsPage),
        children: [
          {
            path: ':chatId',
            resolve: { chatId: chatIdResolver },
            loadComponent: () =>
              import('@domains/chats/feature-selected-chat/selected-chat/selected-chat').then(
                (m) => m.SelectedChat,
              ),
          },
        ],
      },
    ],
  },
];
