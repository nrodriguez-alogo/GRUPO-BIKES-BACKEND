import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { Recover } from './recover';

describe('Recover', () => {
  const endpoint = 'http://localhost:3002/usuarios/olvidarContrasena';
  const correo = 'usuario@ejemplo.com';
  let fixture: ComponentFixture<Recover>;
  let http: HttpTestingController;
  let html: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Recover],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Recover);
    fixture.detectChanges();
    html = fixture.nativeElement;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    http.verify();
  });

  function enviarCorreo(valor: string): void {
    const input = html.querySelector<HTMLInputElement>('#recoverEmail')!;
    input.value = valor;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    html.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
  }

  it('debería mostrar un aviso y omitir el POST si el correo es inválido', () => {
    enviarCorreo('correo-invalido');
    fixture.detectChanges();

    http.expectNone(endpoint);
    expect(html.querySelector('[role="status"]')?.textContent).toContain('ingrese un correo');
  });

  it.each([
    ['Instrucciones enviadas', 'Instrucciones enviadas'],
    ['', 'Revisa tú correo para ver la nueva contraseña'],
  ])('debería mostrar "%s" o el aviso por defecto tras un POST exitoso', (mensaje, aviso) => {
    enviarCorreo(correo);

    const solicitud = http.expectOne({ method: 'POST', url: endpoint });
    expect(solicitud.request.body).toEqual({ correo });
    solicitud.flush({ mensaje });
    fixture.detectChanges();

    expect(html.querySelector('[role="status"]')?.textContent?.trim()).toBe(aviso);
  });

  it('debería mostrar un aviso si falla el envío', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});

    enviarCorreo(correo);
    http.expectOne({ method: 'POST', url: endpoint }).flush(
      { mensaje: 'Servicio no disponible' },
      { status: 503, statusText: 'Service Unavailable' },
    );
    fixture.detectChanges();

    expect(html.querySelector('[role="status"]')?.textContent).toContain('Ocurrió un error al enviar el correo');
  });
});
