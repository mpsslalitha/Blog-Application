import { CanDeactivateFn } from '@angular/router';

export interface HasUnsavedChanges {
  canDeactivate: () => boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (!component?.canDeactivate) {
    return true;
  }

  return component.canDeactivate()
    ? true
    : window.confirm('You have unsaved changes. Leave this page anyway?');
};
