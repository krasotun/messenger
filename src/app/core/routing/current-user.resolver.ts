import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { filter, tap } from 'rxjs';

import { SessionExpiryService } from '@core/session/session-expiry.service';
import { CurrentSessionStore, CurrentSessionStatus, CurrentUser } from '@domains/users';

export const currentUserResolver: ResolveFn<CurrentUser> = () => {
  const store = inject(CurrentSessionStore);
  const sessionExpiry = inject(SessionExpiryService);

  return store.refreshCurrentUser().pipe(
    tap((user) => {
      // HTTP-interceptor уже обрабатывает 401; ответ Anonymous от другого
      // Шлюза тоже должен завершить сессию, но без второго уведомления.
      if (user === null && store.status() === CurrentSessionStatus.Authenticated) {
        sessionExpiry.handle();
      }
    }),
    filter((user): user is CurrentUser => user !== null),
  );
};
