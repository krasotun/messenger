import { render, screen } from '@testing-library/angular/zoneless';
import { userEvent } from '@testing-library/user-event';
import { of } from 'rxjs';

import { AUTH_GATEWAY } from '../../data/auth-gateway';
import { USER_GATEWAY } from '../../data/user-gateway';

import { SettingsPasswordPage } from './settings-password-page';

import { UserMocks } from '@domains/users/testing';
import { NOTIFIER } from '@shared/notifications';
import { NotificationMocks } from '@shared/notifications/testing';

describe('SettingsPasswordPage', () => {
  it('tracks any nonempty password field and clears changes after saving', async () => {
    const userGateway = UserMocks.userGateway();
    userGateway.changePassword.mockReturnValue(of({ passwordChanged: true }));
    const { fixture } = await render(SettingsPasswordPage, {
      providers: [
        { provide: AUTH_GATEWAY, useValue: UserMocks.authGateway() },
        { provide: USER_GATEWAY, useValue: userGateway },
        { provide: NOTIFIER, useValue: NotificationMocks.notifier() },
      ],
    });
    const page = fixture.componentInstance;
    const user = userEvent.setup();
    expect(page.hasUnsavedChanges()).toBe(false);
    for (const label of ['Old password', 'New password']) {
      await user.type(screen.getByLabelText(label), 'Password123');
      expect(page.hasUnsavedChanges()).toBe(true);
      await user.clear(screen.getByLabelText(label));
      expect(page.hasUnsavedChanges()).toBe(false);
    }
    await user.type(screen.getByLabelText('New password'), 'Password456');
    await user.type(screen.getByLabelText('Repeat new password'), 'Password456');
    await user.clear(screen.getByLabelText('New password'));
    expect(page.hasUnsavedChanges()).toBe(true);
    await user.type(screen.getByLabelText('Old password'), 'Password123');
    await user.type(screen.getByLabelText('New password'), 'Password456');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(page.hasUnsavedChanges()).toBe(false);
  });
});
