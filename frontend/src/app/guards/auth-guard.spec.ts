import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';
import { vi } from 'vitest';

import { authGuard } from './auth-guard';

describe('authGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => authGuard(...guardParameters));

  const routerMock = { navigate: vi.fn() };
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    routerMock.navigate.mockClear();

    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: routerMock }],
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });

  it('debería permitir el acceso cuando hay un token en localStorage', () => {
    // Arrange (preparar)
    localStorage.setItem('token', 'token-de-prueba');

    // Act (actuar)
    const resultado = executeGuard(route, state);

    // Assert (verificar)
    expect(resultado).toBe(true);
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('debería bloquear el acceso y redirigir a /login cuando no hay token', () => {
    // Act (actuar) con localStorage vacío gracias al beforeEach.
    const resultado = executeGuard(route, state);

    // Assert (verificar)
    expect(resultado).toBe(false);
    expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/login']);
  });
});
