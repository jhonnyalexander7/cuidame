import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ApiService } from './api.service';
import { UserRole } from './models';

export function roleGuard(allowedRoles: UserRole[]): CanActivateFn {
  return async () => {
    const api = inject(ApiService);
    const router = inject(Router);
    const user = await api.getCurrentUser();

    if (!user) {
      return router.parseUrl('/login');
    }

    if (!allowedRoles.includes(user.role)) {
      const target =
        user.role === 'patient' ? '/paciente' : user.role === 'caregiver' ? '/cuidador' : '/farmacia';
      return router.parseUrl(target);
    }

    return true;
  };
}
