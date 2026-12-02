import { Component, computed, input, viewChild } from '@angular/core';

import { CurrentUser } from '../../data/current-user';
import { UpdateProfileInput } from '../../data/user-gateway';
import { ChangeAvatarForm } from '../change-avatar-form/change-avatar-form';
import { UpdateProfileForm } from '../update-profile-form/update-profile-form';

import { HasUnsavedChanges } from '@core/routing/has-unsaved-changes';

@Component({
  selector: 'app-settings-profile-page',
  imports: [ChangeAvatarForm, UpdateProfileForm],
  templateUrl: './settings-profile-page.html',
  styleUrl: './settings-profile-page.scss',
})
export class SettingsProfilePage implements HasUnsavedChanges {
  private readonly _profileForm = viewChild(UpdateProfileForm);
  private readonly _avatarForm = viewChild(ChangeAvatarForm);

  readonly hasUnsavedChanges = computed(
    () =>
      (this._profileForm()?.updateProfileForm().dirty() ?? false) ||
      (this._avatarForm()?.hasSelectedFile() ?? false),
  );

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
