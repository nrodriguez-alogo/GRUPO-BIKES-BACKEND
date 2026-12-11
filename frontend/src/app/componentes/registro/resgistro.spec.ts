import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { UserService } from '../../services/user-service';
import { Registro } from './registro';

describe('Registro', () => {
  const registerUser = vi.fn<UserService['registerUser']>();
  const datos = { nombre: 'Ana', correo: 'ana@ejemplo.com', contrasena: 'clave-de-prueba', rol: '' };
  let fixture: ComponentFixture<Registro>;
  let html: HTMLElement;
  let router: Router;

  beforeEach(() => {
    registerUser.mockReset();
    TestBed.configureTestingModule({
      imports: [Registro],
      providers: [provideRouter([]), { provide: UserService, useValue: { registerUser } }],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    fixture = TestBed.createComponent(Registro);
    fixture.detectChanges();
    html = fixture.nativeElement;
  });

  afterEach(() => vi.restoreAllMocks());

  function enviarFormulario(): void {
    html.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  it('debería bloquear el envío cuando el correo es inválido', () => {
    fixture.componentInstance.registerForm.setValue({ ...datos, correo: 'correo-invalido' });

    enviarFormulario();

    expect(fixture.componentInstance.registerForm.controls.correo.hasError('email')).toBe(true);
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('campos obligatorios'));
    expect(registerUser).not.toHaveBeenCalled();
  });

  it('debería enviar los datos básicos y dirigir al login tras un registro exitoso', () => {
    fixture.componentInstance.registerForm.setValue(datos);
    registerUser.mockReturnValue(of({ mensaje: 'bien', datos: null }));

    enviarFormulario();

    expect(registerUser).toHaveBeenCalledTimes(1);
    const [formulario] = registerUser.mock.calls[0];
    expect(Object.fromEntries(formulario.entries())).toEqual({
      nombre: datos.nombre, correo: datos.correo, contrasena: datos.contrasena,
    });
    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/login']);
  });

  it('debería mostrar la vista previa y adjuntar la imagen seleccionada', async () => {
    const archivo = new File(['imagen de prueba'], 'perfil.png', { type: 'image/png' });
    const input = html.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { configurable: true, value: [archivo] });
    fixture.componentInstance.registerForm.setValue({ ...datos, rol: 'usuario' });
    registerUser.mockReturnValue(of({ mensaje: 'bien', datos: null }));

    input.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(() => expect(fixture.componentInstance.imagePreview()).toMatch(/^data:image\/png;base64,/));
    fixture.detectChanges();
    const vistaPrevia = html.querySelector<HTMLImageElement>('.profile-preview');
    expect(vistaPrevia?.getAttribute('src')).toBe(fixture.componentInstance.imagePreview());

    enviarFormulario();

    const [formulario] = registerUser.mock.calls[0];
    expect(formulario.get('imagen')).toEqual(archivo);
    expect(formulario.get('rol')).toBe('usuario');

    Object.defineProperty(input, 'files', { value: [] });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.selectedFile()).toBeNull();
    expect(html.querySelector('.profile-preview')).toBeNull();
  });

  it('debería avisar de un error del servidor sin navegar al login', () => {
    const error = new Error('Servidor no disponible');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture.componentInstance.registerForm.setValue(datos);
    registerUser.mockReturnValue(throwError(() => error));

    enviarFormulario();

    expect(window.alert).toHaveBeenCalledWith('Ocurrió un error en el servidor al intentar registrar el usuario');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('debería mostrar el motivo del rechazo del registro sin navegar al login', () => {
    fixture.componentInstance.registerForm.setValue(datos);
    registerUser.mockReturnValue(of({ mensaje: 'El correo ya existe', datos: null }));

    enviarFormulario();

    expect(window.alert).toHaveBeenCalledWith('Ocurrio lo siguiente: El correo ya existe');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
