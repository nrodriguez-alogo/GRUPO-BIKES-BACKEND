import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UserService } from './user-service';
import { ServerResponse } from '../interfaces/user'; 


describe('UserService', () => {
    let service: UserService;
    let httpMock: HttpTestingController;
    
    beforeEach(() => {
    TestBed.configureTestingModule({
    providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ],
    });

    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
});

afterEach(() => {
    httpMock.verify();
});

// Prueba 1: smoke test
it('should be created', () => {
    expect(service).toBeTruthy();
 });

// Prueba 2: registrar usuario (POST con FormData)
    // Arrange (preparar)
it('debería registrar un usuario enviando formData por el método POST', () => {
    const formData = new FormData();
    formData.append('nombre', 'Diego');
    formData.append('correo', 'diegoprueba@gmail.com');
    formData.append('rol', 'usuario');
    
    const mockRespuesta: ServerResponse = {
        mensaje: 'Usuario creado correctamente',
        datos: {
            _id: '1',
            nombre: 'Diego',
            correo: 'diegoprueba@gmail.com',
            imagen: 'diego.jpg',
            rol: 'usuario',
        },
    };
    let resultado: ServerResponse | undefined;
    //Act
    service.registerUser(formData).subscribe((resp)=>{
        resultado = resp;
    });
    //Assert
    const req = httpMock.expectOne('http://localhost:3002/usuarios');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect(req.request.body.get('correo')).toBe('diegoprueba@gmail.com');

    req.flush(mockRespuesta);
    expect(resultado).toEqual(mockRespuesta);
});

});
