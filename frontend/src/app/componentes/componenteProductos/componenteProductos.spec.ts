import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Productos } from '../../interfaces/productos';
import { ProductosService } from '../../services/productos-service';
import { ComponenteProductos } from './componenteProductos';

describe('ComponenteProductos', () => {
  const getAll = vi.fn<ProductosService['getAll']>();
  const nueva: Productos = {
    _id: '1', marca: 'Yamaha', modelo: 'MT-03', descripcion: 'Moto de ciudad',
    imagen: 'mt03.png', color: 'Azul', categoria: 'Nuevas', precio: 24000000,
    estado: 'Nueva', cilindraje: 321,
  };
  const usada: Productos = { ...nueva, _id: '2', modelo: 'FZ', categoria: 'Usadas', estado: 'Usada' };

  beforeEach(() => {
    getAll.mockReset();
    TestBed.configureTestingModule({
      imports: [ComponenteProductos],
      providers: [provideRouter([]), { provide: ProductosService, useValue: { getAll } }],
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('debería mostrar cada moto en su categoría y omitir las categorías ajenas', () => {
    getAll.mockReturnValue(of([nueva, usada, { ...nueva, _id: '3', categoria: 'Accesorios' }]));
    const fixture = TestBed.createComponent(ComponenteProductos);

    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    expect(getAll).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.motosNuevas()).toEqual([nueva]);
    expect(fixture.componentInstance.motosUsadas()).toEqual([usada]);
    expect(html.querySelectorAll('.card')).toHaveLength(2);
    expect(html.querySelector('[aria-labelledby="motos-nuevas"] .card-title')?.textContent).toBe(nueva.modelo);
    expect(html.querySelector('[aria-labelledby="motos-usadas"] .card-title')?.textContent).toBe(usada.modelo);
  });

  it('debería mostrar las categorías vacías si falla la consulta', () => {
    const error = new Error('Catálogo no disponible');
    const registrarError = vi.spyOn(console, 'error').mockImplementation(() => {});
    getAll.mockReturnValue(throwError(() => error));
    const fixture = TestBed.createComponent(ComponenteProductos);

    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelectorAll('.empty-state')).toHaveLength(2);
    expect(html.querySelector('.card')).toBeNull();
    expect(registrarError).toHaveBeenCalledWith('Error al cargar el producto', error);
  });
});
