import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { accountGuard } from './app/account/account.service';
import { RouterOutlet, provideRouter } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
class App {}

bootstrapApplication(App, {
  providers: [provideRouter([
    {
      path: '',
      pathMatch: 'full',
      loadComponent: () => import('./app/free/free.component').then(({ FreeComponent }) => FreeComponent),
    },
    {
      path: 'privacidad',
      canActivate: [accountGuard],
      loadComponent: () => import('./app/account/privacy.component').then(({ PrivacyComponent }) => PrivacyComponent),
    },
    {
      path: 'cuenta',
      canActivate: [accountGuard],
      loadComponent: () => import('./app/account/account.component').then(({ AccountComponent }) => AccountComponent),
    },
  ])],
}).catch(console.error);
