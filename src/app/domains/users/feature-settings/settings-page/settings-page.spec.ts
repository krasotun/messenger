import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet, withComponentInputBinding } from '@angular/router';
import { render, screen, waitFor } from '@testing-library/angular/zoneless';
import { userEvent } from '@testing-library/user-event';
import { DialogService } from 'primeng/dynamicdialog';
import { of, Subject } from 'rxjs';

import { routes } from '../../../../app.routes';
import { AUTH_GATEWAY, CurrentSessionResult } from '../../data/auth-gateway';
import { CurrentSessionStore } from '../../data/current-session-store';
import { USER_GATEWAY } from '../../data/user-gateway';

import { UserMocks } from '@domains/users/testing';
import { NOTIFIER } from '@shared/notifications';
import { NotificationMocks } from '@shared/notifications/testing';

@Component({ selector: 'app-test-host', imports: [RouterOutlet], template: '<router-outlet />' })
class TestHost {}

describe('Settings routing', () => {
  const open = async (url: string, authenticated = true, fresh?: Subject<CurrentSessionResult>) => {
    const authGateway = UserMocks.authGateway();
    authGateway.currentSession.mockReturnValue(
      of(
        authenticated
          ? UserMocks.authenticatedSession(UserMocks.currentUser())
          : UserMocks.anonymousSession(),
      ),
    );
    await render(TestHost, {
      providers: [
        DialogService,
        provideRouter(routes, withComponentInputBinding()),
        { provide: AUTH_GATEWAY, useValue: authGateway },
        { provide: USER_GATEWAY, useValue: UserMocks.userGateway() },
        { provide: NOTIFIER, useValue: NotificationMocks.notifier() },
      ],
      configureTestBed: () => {
        TestBed.inject(CurrentSessionStore).restoreCurrentSession().subscribe();
      },
    });
    authGateway.currentSession.mockClear();
    if (fresh) {
      authGateway.currentSession.mockReturnValue(fresh);
    }
    const router = TestBed.inject(Router);
    const navigation = router.navigateByUrl(url);
    if (!fresh) {
      await navigation;
    }
    return { router, authGateway, navigation };
  };

  it('opens profile by default and navigates between tabs using links', async () => {
    const { router } = await open('/settings');
    expect(router.url).toBe('/settings/profile');
    expect(await screen.findByLabelText('First name')).toHaveValue(
      UserMocks.currentUser().firstName,
    );
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByText('Manage your profile, avatar and password')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');
    await userEvent.setup().click(screen.getByRole('link', { name: 'Password' }));
    await waitFor(() => expect(router.url).toBe('/settings/password'));
    expect(screen.getByRole('link', { name: 'Password' })).toHaveAttribute('aria-current', 'page');
    expect(await screen.findByLabelText('Old password')).toBeInTheDocument();
  });

  it('waits for fresh data before showing the profile and refreshes the header', async () => {
    const fresh = new Subject<CurrentSessionResult>();
    const { navigation, authGateway } = await open('/settings/profile', true, fresh);
    await waitFor(() => expect(authGateway.currentSession).toHaveBeenCalled());
    expect(screen.queryByLabelText('First name')).not.toBeInTheDocument();
    fresh.next(
      UserMocks.authenticatedSession(
        UserMocks.currentUser({ firstName: 'Fresh', displayName: 'Fresh name' }),
      ),
    );
    fresh.complete();
    await navigation;
    expect(await screen.findByLabelText('First name')).toHaveValue('Fresh');
    expect(screen.getByLabelText('Display name')).toHaveValue('Fresh name');
    expect(screen.getByRole('button', { name: 'Avatar Fresh name' })).toBeInTheDocument();
  });

  it('opens password directly without requesting the current user', async () => {
    const { router, authGateway } = await open('/settings/password');
    await waitFor(() => expect(router.url).toBe('/settings/password'));
    expect(await screen.findByLabelText('Old password')).toHaveValue('');
    expect(authGateway.currentSession).not.toHaveBeenCalled();
  });

  it('redirects a guest to sign in', async () => {
    const { router } = await open('/settings/password', false);
    expect(router.url).toBe('/sign-in');
    expect(screen.queryByLabelText('Old password')).not.toBeInTheDocument();
  });
});
