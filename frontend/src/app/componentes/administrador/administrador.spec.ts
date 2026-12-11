import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { UserService } from '../../services/user-service';
import { Administrador } from './administrador';
import { CrudProductos } from './crud-productos/crud-productos';

@Component({ selector: 'app-crud-productos', template: '' })
class CrudProductosStub {}

describe('Administrador', () => {
  const getUserById = vi.fn<UserService['getUserById']>();

  beforeEach(() => {
    getUserById.mockReset();
    localStorage.removeItem('token');
    vi.spyOn(console, 'log').mockImplementation(() => {});
    TestBed.configureTestingModule({
      imports: [Administrador],
      providers: [provideRouter([]), { provide: UserService, useValue: { getUserById } }],
    }).overrideComponent(Administrador, {
      remove: { imports: [CrudProductos] },
      add: { imports: [CrudProductosStub] },
    });
  });

  afterEach(() => {
    localStorage.removeItem('token');
    vi.restoreAllMocks();
  });

  function iniciarSesionDePrueba(): void {
    const cabecera = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const perfil = btoa(JSON.stringify({ id: '1', nombre: 'Ana inicial', imagen: 'imagenes/inicial.png' }));
    localStorage.setItem('token', [cabecera, perfil, 'firma-de-prueba'].join('.'));
  }

  it('debería mostrar el perfil predeterminado si no hay token', () => {
    const fixture = TestBed.createComponent(Administrador);

    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.admin-profile span')?.textContent).toBe('Administrador');
    expect(html.querySelector('.admin-profile img')?.getAttribute('src')).toContain('default-user.svg');
    expect(getUserById).not.toHaveBeenCalled();
  });

  it('debería consultar el perfil del administrador y mostrar el nombre actualizado', () => {
    iniciarSesionDePrueba();
    getUserById.mockReturnValue(of({ mensaje: 'bien', datos: { nombre: 'Ana actualizada', imagen: 'ana.png' } }));
    const fixture = TestBed.createComponent(Administrador);

    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    expect(getUserById).toHaveBeenCalledExactlyOnceWith('1');
    expect(html.querySelector('.admin-profile span')?.textContent).toBe('Ana actualizada');
    expect(html.querySelector('.admin-profile img')?.getAttribute('src')).toContain('/imagenes/ana.png');
  });

  it('debería conservar los datos del token si no puede cargar el perfil actualizado', () => {
    iniciarSesionDePrueba();
    const error = new Error('Perfil no disponible');
    const registrarError = vi.spyOn(console, 'error').mockImplementation(() => {});
    getUserById.mockReturnValue(throwError(() => error));
    const fixture = TestBed.createComponent(Administrador);

    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.admin-profile span')?.textContent).toBe('Ana inicial');
    expect(registrarError).toHaveBeenCalledWith('Error al obtener datos el admin: ', error);
  });

  it('debería cerrar la sesión desde el panel y volver al login', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Administrador);
    fixture.detectChanges();
    localStorage.setItem('token', 'token-de-prueba');

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.admin-profile button')!.click();

    expect(localStorage.getItem('token')).toBeNull();
    expect(navegar).toHaveBeenCalledExactlyOnceWith(['/login']);
  });
});
