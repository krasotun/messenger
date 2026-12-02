import { Component } from '@angular/core';

import { ChangePasswordForm } from '../change-password-form/change-password-form';

@Component({
  selector: 'app-settings-password-page',
  imports: [ChangePasswordForm],
  templateUrl: './settings-password-page.html',
  styleUrl: './settings-password-page.scss',
})
export class SettingsPasswordPage {}
