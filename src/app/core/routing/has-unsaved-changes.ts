import { Signal } from '@angular/core';

export interface HasUnsavedChanges {
  readonly hasUnsavedChanges: Signal<boolean>;
}
