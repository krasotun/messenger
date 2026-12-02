import { Component, computed, input } from '@angular/core';

import { CurrentUser } from '../../data/current-user';
import { UpdateProfileInput } from '../../data/user-gateway';
import { ChangeAvatarForm } from '../change-avatar-form/change-avatar-form';
import { UpdateProfileForm } from '../update-profile-form/update-profile-form';

@Component({
  selector: 'app-settings-profile-page',
  imports: [ChangeAvatarForm, UpdateProfileForm],
  templateUrl: './settings-profile-page.html',
  styleUrl: './settings-profile-page.scss',
})
export class SettingsProfilePage {
  readonly currentUser = input.required<CurrentUser>();

  protected readonly profile = computed<UpdateProfileInput>(() => {
    const { firstName, secondName, displayName, login, email, phone } = this.currentUser();

    return {
      firstName,
      secondName,
      displayName: displayName ?? '',
      login,
      email,
      phone,
    };
  });
}
