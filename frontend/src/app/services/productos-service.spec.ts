import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductosService } from './productos-service';

describe('ProductosService', () => {
  let service: ProductosService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
        providers:[
        provideHttpClient(),
        provideHttpClientTesting(),
    ],
});
    service = TestBed.inject(ProductosService);
    httpMock = TestBed.inject(HttpTestingController);

  });
    
    afterEach(()=>{
        httpMock.verify();
    });

    //Prueba 1 smoke test

  it('should be created', () => {//Espera que se cree el servicio
    expect(service).toBeTruthy();
  });

//Prueba 2 obtener productos (GET)

  //Arrange (preparar)
  it('debería obtener todos los productos y extraer la respuesta.data (GET)',()=>{
    const mockRespuestaApi ={
        datos: [
            {_id: '1', nombre: 'Producto1'},
            {_id: '2', nombre: 'Producto2'},
        ],
    };

    let resultado: any;

    //Act (actuar)
    service.getAll().subscribe((productos)=>{
        resultado = productos;
    });
    const req = httpMock.expectOne('http://localhost:3002/productos');

    //Assert (verificar)

    expect(req.request.method). toBe('GET');
    req.flush(mockRespuestaApi);
    expect(resultado.length).toBe(2);
    expect(resultado).toEqual(mockRespuestaApi.datos);
    });

    //Prueba 3 eliminar productos

    it ('debería eliminar un producto por si Id (DELETE)', ()=>{
        const mockRespuesta = {mensaje: 'Prodcto eliminado'};
        let resultado: any;

        service.delete('123').subscribe((resp) => {
    resultado = resp;
  });

  const req = httpMock.expectOne('http://localhost:3002/productos/123');
  expect(req.request.method).toBe('DELETE');

  req.flush(mockRespuesta);

  expect(resultado).toEqual(mockRespuesta);
    });
});
