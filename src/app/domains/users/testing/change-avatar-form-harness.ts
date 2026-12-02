import { ComponentHarness } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { within } from '@testing-library/dom';
import { userEvent } from '@testing-library/user-event';

export class ChangeAvatarFormHarness extends ComponentHarness {
  static hostSelector = 'app-change-avatar-form';

  async upload(file: File): Promise<void> {
    const host = TestbedHarnessEnvironment.getNativeElement(await this.host());
    if (!(host instanceof HTMLElement)) {
      throw new Error('The avatar form host must be an HTML element');
    }
    await userEvent
      .setup()
      .upload(within(host).getByLabelText(/^Avatar/, { selector: 'input' }), file);
  }
}
