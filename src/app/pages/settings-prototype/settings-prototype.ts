import { Component, computed, inject, isDevMode, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonDirective } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { map } from 'rxjs';

import { Avatar } from '@shared/ui/avatar/avatar';

// ПРОТОТИП, не продакшен: три раскладки страницы Настроек на одном роуте,
// переключаются через ?variant=. После выбора варианта файл удаляется.
type Variant = 'A' | 'B' | 'C';
type SettingsTab = 'profile' | 'password';

const variantOrder: Variant[] = ['A', 'B', 'C'];

const variantNames: Record<Variant, string> = {
  A: 'Top tabs',
  B: 'Sidebar',
  C: 'Single page',
};

@Component({
  selector: 'app-settings-prototype',
  imports: [Avatar, ButtonDirective, InputText],
  templateUrl: './settings-prototype.html',
  styleUrl: './settings-prototype.scss',
  host: {
    '(document:keydown)': 'onDocumentKeydown($event)',
  },
})
export class SettingsPrototype {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);

  protected readonly isDevMode = isDevMode;

  private readonly _variantParam = toSignal(
    this._route.queryParamMap.pipe(map((params) => params.get('variant'))),
    { initialValue: this._route.snapshot.queryParamMap.get('variant') },
  );

  protected readonly variant = computed<Variant>(() => {
    const variant = this._variantParam()?.toUpperCase();

    return variant === 'B' || variant === 'C' ? variant : 'A';
  });

  protected readonly variantName = computed(() => variantNames[this.variant()]);

  protected readonly tab = signal<SettingsTab>('profile');

  protected showPreviousVariant(): void {
    const index = variantOrder.indexOf(this.variant());
    const previousIndex = (index - 1 + variantOrder.length) % variantOrder.length;

    this._showVariant(variantOrder[previousIndex]);
  }

  protected showNextVariant(): void {
    const index = variantOrder.indexOf(this.variant());
    const nextIndex = (index + 1) % variantOrder.length;

    this._showVariant(variantOrder[nextIndex]);
  }

  protected onDocumentKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;

    if (
      target?.tagName === 'INPUT' ||
      target?.tagName === 'TEXTAREA' ||
      target?.isContentEditable
    ) {
      return;
    }

    if (event.key === 'ArrowLeft') {
      this.showPreviousVariant();
    }

    if (event.key === 'ArrowRight') {
      this.showNextVariant();
    }
  }

  private _showVariant(variant: Variant): void {
    void this._router.navigate([], {
      relativeTo: this._route,
      queryParams: { variant },
      replaceUrl: true,
    });
  }
}
