import { Component, computed, viewChild } from '@angular/core';

import { ChangePasswordForm } from '../change-password-form/change-password-form';

import { HasUnsavedChanges } from '@core/routing/has-unsaved-changes';

@Component({
  selector: 'app-settings-password-page',
  imports: [ChangePasswordForm],
  templateUrl: './settings-password-page.html',
  styleUrl: './settings-password-page.scss',
})
export class SettingsPasswordPage implements HasUnsavedChanges {
  private readonly _passwordForm = viewChild(ChangePasswordForm);

  readonly hasUnsavedChanges = computed(() => {
    const value = this._passwordForm()?.changePasswordForm().value();
    return value ? Object.values(value).some((field) => field !== '') : false;
  });
}
