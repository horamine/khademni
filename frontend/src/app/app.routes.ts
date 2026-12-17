import { Routes, UrlMatchResult, UrlSegment } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { examinerGuard } from './core/guards/examiner.guard';
import { Role } from './core/models/user.model';
import { MainLayout } from './layouts/main-layout/main-layout';

/** /messages or /messages/12 (id as a route parameter). */
export function messagesMatcher(segments: UrlSegment[]): UrlMatchResult | null {
  if (segments[0]?.path !== 'messages' || segments.length > 2) return null;
  if (segments.length === 2 && !/^\d+$/.test(segments[1].path)) return null;
  return {
    consumed: segments,
    posParams: segments.length === 2 ? { id: segments[1] } : {}
  };
}

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/home/home').then((m) => m.HomeComponent)
      },
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login/login').then((m) => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register').then((m) => m.RegisterComponent)
      },
      // Platform home (offers, feed, open missions): where members and companies land; a visitor
      // reads it too, without publishing nor contacting. It draws its own header (bare layout).
      {
        path: 'accueil',
        loadComponent: () =>
          import('./features/accueil/accueil').then((m) => m.AccueilComponent)
      },
      // « À propos »: the problem, the answer and how it works, readable without an account
      {
        path: 'a-propos',
        loadComponent: () =>
          import('./features/about/about').then((m) => m.AboutComponent)
      },
      // The standard of each métier and the promotion in progress, readable without an account
      {
        path: 'standard',
        loadComponent: () =>
          import('./features/selection/standard/standard').then((m) => m.StandardComponent)
      },
      // Public profile of a freelancer, readable without an account (the CV stays for companies)
      {
        path: 'freelancers/:id',
        loadComponent: () =>
          import('./features/freelancers/public-profile/public-profile').then((m) => m.PublicProfileComponent)
      },
      // Messages, for every signed-in user (access to each conversation is checked by the API).
      // One route for /messages and /messages/:id, so that the page stays in place when
      // another conversation is opened.
      {
        matcher: messagesMatcher,
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/messages/messages').then((m) => m.MessagesComponent)
      },
      // Examiner space: admins and admitted members (the API checks each assignment)
      {
        path: 'selection/examens',
        canActivate: [authGuard, examinerGuard],
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/selection/examinations/examinations').then((m) => m.ExaminationsComponent)
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/selection/examination/examination').then((m) => m.ExaminationComponent)
          }
        ]
      },
      // Freelancer routes
      {
        path: 'freelancer',
        canActivate: [authGuard, roleGuard([Role.FREELANCER])],
        children: [
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./features/freelancer/dashboard/dashboard').then((m) => m.FreelancerDashboardComponent)
          },
          // « Mon portfolio »: where a new freelancer lands after signing up
          {
            path: 'portfolio',
            loadComponent: () =>
              import('./features/freelancer/profile/profile').then((m) => m.FreelancerProfileComponent)
          },
          { path: 'profile', redirectTo: 'portfolio', pathMatch: 'full' },
          // Selection: the dossiers of the freelancer; /dossiers/:id is the link of the notifications
          {
            path: 'selection',
            loadComponent: () =>
              import('./features/freelancer/selection/selection-home/selection-home').then((m) => m.SelectionHomeComponent)
          },
          {
            path: 'selection/dossiers/:id',
            loadComponent: () =>
              import('./features/freelancer/selection/dossier-page/dossier-page').then((m) => m.DossierPageComponent)
          },
          {
            path: 'projects',
            loadComponent: () =>
              import('./features/freelancer/projects/projects').then((m) => m.FreelancerProjectsComponent)
          },
          {
            path: 'applications',
            loadComponent: () =>
              import('./features/freelancer/applications/applications').then((m) => m.FreelancerApplicationsComponent)
          },
          {
            path: 'invitations',
            loadComponent: () =>
              import('./features/freelancer/invitations/invitations').then((m) => m.FreelancerInvitationsComponent)
          },
          {
            path: 'contracts',
            loadComponent: () =>
              import('./features/freelancer/contracts/contracts').then((m) => m.FreelancerContractsComponent)
          },
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
      },
      // Client routes
      {
        path: 'client',
        canActivate: [authGuard, roleGuard([Role.CLIENT])],
        children: [
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./features/client/dashboard/dashboard').then((m) => m.ClientDashboardComponent)
          },
          {
            path: 'projects',
            loadComponent: () =>
              import('./features/client/projects/projects').then((m) => m.ClientProjectsComponent)
          },
          {
            path: 'projects/new',
            loadComponent: () =>
              import('./features/client/create-project/create-project').then((m) => m.CreateProjectComponent)
          },
          {
            path: 'projects/:id/edit',
            loadComponent: () =>
              import('./features/client/create-project/create-project').then((m) => m.CreateProjectComponent)
          },
          {
            path: 'projects/:id',
            loadComponent: () =>
              import('./features/client/project-detail/project-detail').then((m) => m.ClientProjectDetailComponent)
          },
          {
            path: 'create-project',
            loadComponent: () =>
              import('./features/client/create-project/create-project').then((m) => m.CreateProjectComponent)
          },
          {
            path: 'freelancers',
            loadComponent: () =>
              import('./features/client/freelancers/freelancers').then((m) => m.ClientFreelancersComponent)
          },
          {
            path: 'contracts',
            loadComponent: () =>
              import('./features/client/contracts/contracts').then((m) => m.ClientContractsComponent)
          },
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
      },
      // Admin routes
      {
        path: 'admin',
        canActivate: [authGuard, roleGuard([Role.ADMIN])],
        children: [
          {
            path: 'tableau-de-bord',
            loadComponent: () =>
              import('./features/admin/live/live-dashboard').then((m) => m.LiveDashboardComponent)
          },
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./features/admin/dashboard/dashboard').then((m) => m.AdminDashboardComponent)
          },
          {
            path: 'users',
            loadComponent: () =>
              import('./features/admin/users/users').then((m) => m.AdminUsersComponent)
          },
          {
            path: 'projects',
            loadComponent: () =>
              import('./features/admin/projects/projects').then((m) => m.AdminProjectsComponent)
          },
          {
            path: 'applications',
            loadComponent: () =>
              import('./features/admin/applications/applications').then((m) => m.AdminApplicationsComponent)
          },
          {
            path: 'contracts',
            loadComponent: () =>
              import('./features/admin/contracts/contracts').then((m) => m.AdminContractsComponent)
          },
          {
            path: 'selection',
            loadComponent: () =>
              import('./features/admin/selection/admin-selection').then((m) => m.AdminSelectionComponent)
          },
          {
            path: 'une',
            loadComponent: () =>
              import('./features/admin/une/admin-une').then((m) => m.AdminUneComponent)
          },
          {
            path: 'selection/dossiers/:id',
            loadComponent: () =>
              import('./features/admin/selection/admin-dossier').then((m) => m.AdminDossierComponent)
          },
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
      },
      { path: '**', redirectTo: '' }
    ]
  }
];
