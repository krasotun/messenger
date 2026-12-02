import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { inputBinding } from '@angular/core';
import { render, screen } from '@testing-library/angular/zoneless';
import { userEvent } from '@testing-library/user-event';
import { of } from 'rxjs';

import { AUTH_GATEWAY } from '../../data/auth-gateway';
import { CurrentSessionStore } from '../../data/current-session-store';
import { USER_GATEWAY } from '../../data/user-gateway';

import { SettingsProfilePage } from './settings-profile-page';

import { ChangeAvatarFormHarness, UserMocks } from '@domains/users/testing';
import { NOTIFIER } from '@shared/notifications';
import { NotificationMocks } from '@shared/notifications/testing';

describe('SettingsProfilePage', () => {
  it('tracks profile fields and clears changes after saving', async () => {
    const authGateway = UserMocks.authGateway();
    const userGateway = UserMocks.userGateway();
    authGateway.currentSession.mockReturnValue(of(UserMocks.authenticatedSession()));
    userGateway.updateProfile.mockReturnValue(
      of({ user: UserMocks.currentUser({ firstName: 'Changed' }) }),
    );
    const { fixture } = await render(SettingsProfilePage, {
      bindings: [inputBinding('currentUser', () => UserMocks.currentUser())],
      providers: [
        { provide: AUTH_GATEWAY, useValue: authGateway },
        { provide: USER_GATEWAY, useValue: userGateway },
        { provide: NOTIFIER, useValue: NotificationMocks.notifier() },
      ],
      configureTestBed: (testBed) =>
        testBed.inject(CurrentSessionStore).restoreCurrentSession().subscribe(),
    });
    const page = fixture.componentInstance;
    expect(page.hasUnsavedChanges()).toBe(false);
    const user = userEvent.setup();
    await user.clear(screen.getByLabelText('First name'));
    await user.type(screen.getByLabelText('First name'), 'Changed');
    expect(page.hasUnsavedChanges()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(page.hasUnsavedChanges()).toBe(false);
  });

  it('tracks a selected avatar until it is saved', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:avatar');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const authGateway = UserMocks.authGateway();
    authGateway.currentSession.mockReturnValue(of(UserMocks.authenticatedSession()));
    const userGateway = UserMocks.userGateway();
    userGateway.changeAvatar.mockReturnValue(of({ user: UserMocks.currentUser() }));
    const { fixture } = await render(SettingsProfilePage, {
      bindings: [inputBinding('currentUser', () => UserMocks.currentUser())],
      providers: [
        { provide: AUTH_GATEWAY, useValue: authGateway },
        { provide: USER_GATEWAY, useValue: userGateway },
        { provide: NOTIFIER, useValue: NotificationMocks.notifier() },
      ],
      configureTestBed: (testBed) =>
        testBed.inject(CurrentSessionStore).restoreCurrentSession().subscribe(),
    });
    const page = fixture.componentInstance;
    expect(page.hasUnsavedChanges()).toBe(false);
    const avatarForm =
      await TestbedHarnessEnvironment.loader(fixture).getHarness(ChangeAvatarFormHarness);
    await avatarForm.upload(new File(['image'], 'avatar.png', { type: 'image/png' }));
    expect(page.hasUnsavedChanges()).toBe(true);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Change avatar' }));
    expect(page.hasUnsavedChanges()).toBe(false);
  });
});
