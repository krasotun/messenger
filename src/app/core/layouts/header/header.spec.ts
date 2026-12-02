import { Component } from '@angular/core';
import { provideRouter } from '@angular/router';
import { render } from '@testing-library/angular/zoneless';

import { Header } from './header';

import { CurrentUserAvatarMenu } from '@domains/users';

@Component({
  selector: 'app-current-user-avatar-menu',
  template: '',
})
class CurrentUserAvatarMenuStub {}

describe('Header', () => {
  it('should create', async () => {
    const { fixture } = await render(Header, {
      providers: [provideRouter([])],
      importOverrides: [{ replace: CurrentUserAvatarMenu, with: CurrentUserAvatarMenuStub }],
      waitForStableOnRender: true,
    });

    expect(fixture.componentInstance).toBeTruthy();
  });
});
