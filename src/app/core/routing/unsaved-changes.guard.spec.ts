import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { render, screen } from '@testing-library/angular/zoneless';
import { userEvent } from '@testing-library/user-event';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';

import { unsavedChangesGuard } from './unsaved-changes.guard';

import { RESOURCES_BASE_URL } from '@core/tokens';
import { CurrentSessionStore, CurrentSessionStatus, provideUsers } from '@domains/users';
import { NOTIFIER } from '@shared/notifications';
import { NotificationMocks } from '@shared/notifications/testing';

@Component({ selector: 'app-test-page', template: '' })
class TestPage {
  readonly hasUnsavedChanges = signal(false);
}

@Component({
  selector: 'app-test-host',
  imports: [RouterOutlet, ConfirmDialog],
  template: '<router-outlet /><p-confirmdialog />',
})
class TestHost {}

describe('unsavedChangesGuard', () => {
  it.each([
    { dirty: false, status: CurrentSessionStatus.Authenticated, decision: null, allowed: true },
    { dirty: true, status: CurrentSessionStatus.Authenticated, decision: 'Stay', allowed: false },
    { dirty: true, status: CurrentSessionStatus.Authenticated, decision: 'Leave', allowed: true },
    { dirty: true, status: CurrentSessionStatus.Anonymous, decision: null, allowed: true },
    { dirty: true, status: CurrentSessionStatus.Unknown, decision: null, allowed: true },
  ])(
    'handles $status with dirty=$dirty and $decision',
    async ({ dirty, status, decision, allowed }) => {
      const { fixture } = await render(TestHost, {
        providers: [
          ConfirmationService,
          provideHttpClient(),
          provideHttpClientTesting(),
          provideUsers(),
          { provide: RESOURCES_BASE_URL, useValue: '/resources' },
          provideRouter([
            { path: 'edit', component: TestPage, canDeactivate: [unsavedChangesGuard] },
            { path: 'next', component: TestPage },
          ]),
          { provide: NOTIFIER, useValue: NotificationMocks.notifier() },
        ],
      });
      if (status !== CurrentSessionStatus.Unknown) {
        TestBed.inject(CurrentSessionStore).restoreCurrentSession().subscribe();
        const request = TestBed.inject(HttpTestingController).expectOne('/auth/user');
        if (status === CurrentSessionStatus.Authenticated) {
          request.flush({
            id: 1,
            first_name: 'First',
            second_name: 'Second',
            display_name: null,
            login: 'login',
            email: 'user@example.com',
            phone: '79999999999',
            avatar: null,
          });
        } else {
          request.flush({}, { status: 401, statusText: 'Unauthorized' });
        }
      }
      const router = TestBed.inject(Router);
      await router.navigateByUrl('/edit');
      const outlet = fixture.debugElement.query(By.directive(RouterOutlet));
      const page = outlet.injector.get(RouterOutlet).component;
      if (!(page instanceof TestPage)) {
        throw new Error('Expected test page');
      }
      page.hasUnsavedChanges.set(dirty);
      const navigation = router.navigateByUrl('/next');
      if (decision) {
        expect(await screen.findByText('Unsaved changes')).toBeInTheDocument();
        expect(screen.getByText('Leave this page? Your changes will be lost.')).toBeInTheDocument();
        await userEvent.setup().click(screen.getByRole('button', { name: decision }));
      }
      expect(await navigation).toBe(allowed);
      expect(router.url).toBe(allowed ? '/next' : '/edit');
      expect(screen.queryByText('Unsaved changes')).not.toBeInTheDocument();
    },
  );
});
