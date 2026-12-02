import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { Observable } from 'rxjs';

import { HasUnsavedChanges } from './has-unsaved-changes';

import { CurrentSessionStatus, CurrentSessionStore } from '@domains/users';

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (page) => {
  const currentSessionStore = inject(CurrentSessionStore);

  if (
    currentSessionStore.status() !== CurrentSessionStatus.Authenticated ||
    !page.hasUnsavedChanges()
  ) {
    return true;
  }

  const confirmationService = inject(ConfirmationService);

  return new Observable<boolean>((subscriber) => {
    confirmationService.confirm({
      header: 'Unsaved changes',
      message: 'Leave this page? Your changes will be lost.',
      acceptLabel: 'Leave',
      rejectLabel: 'Stay',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => {
        subscriber.next(true);
        subscriber.complete();
      },
      reject: () => {
        subscriber.next(false);
        subscriber.complete();
      },
    });
  });
};
