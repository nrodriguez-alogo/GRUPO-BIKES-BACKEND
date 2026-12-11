import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { Credential } from '../../interfaces/credential';
import { LoginService } from '../../services/login-service';
import { Login } from './login';

describe('Login', () => {
  const credenciales: Credential = {
    username: 'usuario@ejemplo.com',
    contrasena: 'clave-de-prueba',
  };
  const loginServiceMock = {
    login: vi.fn<LoginService['login']>(),
    decodeToken: vi.fn<LoginService['decodeToken']>(),
  };

  let component: Login;
  let fixture: ComponentFixture<Login>;
  let html: HTMLElement;
  let router: Router;

  beforeEach(async () => {
    localStorage.removeItem('token');
    loginServiceMock.login.mockReset();
    loginServiceMock.decodeToken.mockReset();
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: LoginService, useValue: loginServiceMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
    html = fixture.nativeElement;
  });

  afterEach(() => {
    localStorage.removeItem('token');
    vi.restoreAllMocks();
  });

  function escribirCredenciales(datos: Credential): void {
    const correo = html.querySelector<HTMLInputElement>('#email')!;
    const contrasena = html.querySelector<HTMLInputElement>('#password')!;

    correo.value = datos.username;
    correo.dispatchEvent(new Event('input', { bubbles: true }));
    contrasena.value = datos.contrasena;
    contrasena.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it.each(['username', 'contrasena'] as const)(
    'debería impedir el inicio de sesión si falta %s',
    (campo) => {
      // Arrange (preparar)
      escribirCredenciales({ ...credenciales, [campo]: '' });

      // Act (actuar)
      const formulario = html.querySelector('form')!;
      formulario.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      // Assert (verificar)
      expect(component.CredentialsForm.controls[campo].hasError('required')).toBe(true);
      expect(loginServiceMock.login).not.toHaveBeenCalled();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['administrador', '/administrador'],
    ['usuario', '/home'],
  ])('debería guardar el token y dirigir el rol %s a %s', (rol, destino) => {
    // Arrange (preparar)
    const token = 'token-de-prueba';
    const mensaje = 'Inicio de sesión exitoso';
    loginServiceMock.login.mockReturnValue(of({ resultado: 'bien', datos: token, mensaje }));
    loginServiceMock.decodeToken.mockReturnValue({ rol });
    escribirCredenciales(credenciales);

    // Act (actuar)
    html.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();

    // Assert (verificar)
    expect(loginServiceMock.login).toHaveBeenCalledExactlyOnceWith(credenciales);
    expect(loginServiceMock.decodeToken).toHaveBeenCalledExactlyOnceWith(token);
    expect(localStorage.getItem('token')).toBe(token);
    expect(window.alert).toHaveBeenCalledWith(mensaje);
    expect(router.navigateByUrl).toHaveBeenCalledExactlyOnceWith(destino);
  });

  it('debería mantener la sesión cerrada cuando el servicio rechaza las credenciales', () => {
    // Arrange (preparar)
    loginServiceMock.login.mockReturnValue(of({ resultado: 'mal', mensaje: 'Credenciales inválidas' }));
    escribirCredenciales(credenciales);

    // Act (actuar)
    html.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();

    // Assert (verificar)
    expect(loginServiceMock.login).toHaveBeenCalledExactlyOnceWith(credenciales);
    expect(loginServiceMock.decodeToken).not.toHaveBeenCalled();
    expect(localStorage.getItem('token')).toBeNull();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('debería navegar a /recover al pulsar el botón de recuperación', () => {
    // Arrange (preparar)
    const botonRecuperar = html.querySelector<HTMLButtonElement>('button[type="button"]')!;

    // Act (actuar)
    botonRecuperar.click();

    // Assert (verificar)
    expect(router.navigateByUrl).toHaveBeenCalledTimes(1);
    const [destino] = vi.mocked(router.navigateByUrl).mock.calls[0];
    expect(destino.toString()).toBe('/recover');
    expect(loginServiceMock.login).not.toHaveBeenCalled();
  });
});
