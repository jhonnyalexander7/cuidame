import { Routes } from '@angular/router';
import { roleGuard } from './core/role.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'paciente',
    canActivate: [roleGuard(['patient'])],
    loadComponent: () =>
      import('./pages/patient-today/patient-today.page').then((m) => m.PatientTodayPage),
  },
  {
    path: 'cuidador',
    canActivate: [roleGuard(['caregiver'])],
    loadComponent: () =>
      import('./pages/caregiver/caregiver.page').then((m) => m.CaregiverPage),
  },
  {
    path: 'farmacia',
    canActivate: [roleGuard(['pharmacy'])],
    loadComponent: () =>
      import('./pages/pharmacy/pharmacy.page').then((m) => m.PharmacyPage),
  },
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/landing/landing.page').then((m) => m.LandingPage),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
