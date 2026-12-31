import { Routes } from '@angular/router';
import { InvitationPageComponent } from './pages/invitation-page/invitation-page.component';

export const routes: Routes = [
  {
    path: '',
    component: InvitationPageComponent,
  },
  {
    path: 'admin',
    loadComponent: () =>
      import('./pages/admin-page/admin-page.component').then((m) => m.AdminPageComponent),
  },
  {
    path: 'invite/:guestId',
    component: InvitationPageComponent,
  },
  {
    path: ':guestId',
    component: InvitationPageComponent,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
