import { inject } from '@angular/core';
import { type CanMatchFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Zone admin : redirige vers /login (en gardant la page demandée) si personne n'est connecté. */
export const authGuard: CanMatchFn = async (_route, segments) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (await auth.restore()) return true;
  const redirect = '/' + segments.map((s) => s.path).join('/');
  return router.createUrlTree(['/login'], redirect === '/' ? {} : { queryParams: { redirect } });
};

/** Page de login : inutile si on est déjà connecté. */
export const guestGuard: CanMatchFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return (await auth.restore()) ? router.createUrlTree(['/']) : true;
};
