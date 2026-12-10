import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LoginService } from './login-service';
import { Credential } from '../interfaces/credential';

describe('LoginService', () => {
  let service: LoginService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(LoginService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // Prueba 1: smoke test
  it('debería crearse el servicio', () => {
    expect(service).toBeTruthy();
  });

  // Prueba 2: login (POST con credenciales)
  it('debería enviar las credenciales por POST al login', () => {
    // Arrange (preparar)
    const mockCredenciales: Credential = { username: 'profe', contrasena: '123456' };
    const mockRespuesta = { token: 'token-falso-123' };
    let resultado: any;

    // Act (actuar)
    service.login(mockCredenciales).subscribe((resp) => {
      resultado = resp;
    });

    const req = httpMock.expectOne('http://localhost:3002/login');

    // Assert (verificar)
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(mockCredenciales);

    req.flush(mockRespuesta);

    expect(resultado).toEqual(mockRespuesta);
  });

  // Prueba 3: decodeToken (JWT sin HTTP)
  it('debería decodificar un token JWT y devolver los datos del usuario', () => {
    // Arrange (preparar)
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({ id: '123', username: 'profe' }));
    const tokenFalso = `${header}.${payload}.firma-falsa`;

    // Act (actuar)
    const datosDecodificados = service.decodeToken(tokenFalso);

    // Assert (verificar)
    expect(datosDecodificados).toEqual({ id: '123', username: 'profe' });
  });
});