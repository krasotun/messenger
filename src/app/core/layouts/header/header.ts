import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CurrentUserAvatarMenu } from '@domains/users';

@Component({
  selector: 'app-header',
  imports: [CurrentUserAvatarMenu, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {}
