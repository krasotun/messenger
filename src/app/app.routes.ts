import { Routes } from '@angular/router';

import { authenticatedOnlyGuard } from '@core/routing/authenticated-only.guard';
import { guestOnlyGuard } from '@core/routing/guest-only.guard';

export const routes: Routes = [
  // ПРОТОТИП страницы Настроек: три раскладки, ?variant=A|B|C. Удаляется
  // после выбора варианта.
  {
    path: 'prototype/settings',
    loadComponent: () =>
      import('./pages/settings-prototype/settings-prototype').then((m) => m.SettingsPrototype),
  },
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
        path: '',
        loadComponent: () => import('./pages/chats-page/chats-page').then((m) => m.ChatsPage),
        children: [
          {
            path: ':chatId',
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
