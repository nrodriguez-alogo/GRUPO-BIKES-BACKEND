import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Productos } from '../../../interfaces/productos';
import { ProductosService } from '../../../services/productos-service';
import { CrudProductos } from './crud-productos';

describe('CrudProductos', () => {
  const moto = {
    _id: 'moto-1', marca: 'Yamaha', modelo: 'MT-03', descripcion: 'Moto de ciudad',
    imagen: 'mt03.png', color: 'Azul', categoria: 'Nuevas', precio: 24000000,
    estado: 'Nueva', cilindraje: 321,
  } satisfies Productos;
  const servicio = {
    getAll: vi.fn<ProductosService['getAll']>(),
    crear: vi.fn<ProductosService['crear']>(),
    actualizar: vi.fn<ProductosService['actualizar']>(),
    delete: vi.fn<ProductosService['delete']>(),
  };
  let fixture: ComponentFixture<CrudProductos>;
  let componente: CrudProductos;
  let html: HTMLElement;

  beforeEach(() => {
    vi.resetAllMocks();
    servicio.getAll.mockReturnValue(of([moto]));
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    TestBed.configureTestingModule({
      imports: [CrudProductos],
      providers: [{ provide: ProductosService, useValue: servicio }],
    });
    fixture = TestBed.createComponent(CrudProductos);
    componente = fixture.componentInstance;
    html = fixture.nativeElement;
  });

  afterEach(() => vi.restoreAllMocks());

  it('debería listar los productos y copiar los datos de la fila al pulsar Editar', () => {
    fixture.detectChanges();

    const fila = html.querySelector('tbody tr')!;
    expect(fila.textContent).toContain(moto.modelo);
    fila.querySelector<HTMLButtonElement>('button.btn-warning')!.click();

    expect(servicio.getAll).toHaveBeenCalledTimes(1);
    expect(componente.modo()).toBe('editar');
    expect(componente.mostrarFormulario()).toBe(true);
    expect(componente.productoForm).toEqual(moto);
    expect(componente.productoForm).not.toBe(moto);
  });

  it('debería abrir el modo de creación desde Nuevo producto y exigir una imagen', () => {
    fixture.detectChanges();
    html.querySelector<HTMLButtonElement>('button.btn-success')!.click();
    componente.crearProducto();

    expect(componente.modo()).toBe('crear');
    expect(componente.mostrarFormulario()).toBe(true);
    expect(window.alert).toHaveBeenCalledWith('Por favor selecciona una imagen');
    expect(servicio.crear).not.toHaveBeenCalled();
  });

  it('debería enviar los datos y la imagen al crear y recargar el listado después', () => {
    servicio.crear.mockReturnValue(of({}));
    const archivo = new File(['imagen de prueba'], 'moto.png', { type: 'image/png' });
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', { value: [archivo] });
    input.addEventListener('change', (evento) => componente.onFileSelected(evento));
    componente.prepararCrear();
    componente.productoForm = { ...moto };

    input.dispatchEvent(new Event('change'));
    componente.crearProducto();

    expect(servicio.crear).toHaveBeenCalledTimes(1);
    const [datos] = servicio.crear.mock.calls[0];
    expect(datos.get('imagen')).toEqual(archivo);
    expect(datos.get('modelo')).toBe(moto.modelo);
    expect(datos.get('precio')).toBe(String(moto.precio));
    expect(datos.get('cilindraje')).toBe(String(moto.cilindraje));
    expect(componente.mostrarFormulario()).toBe(false);
    expect(componente.selectedFile()).toBeNull();
    expect(servicio.getAll).toHaveBeenCalledTimes(1);
  });

  it('debería enviar la edición por ID sin reemplazar la imagen si no se elige otra', () => {
    servicio.actualizar.mockReturnValue(of({}));
    componente.seleccionarParaEditar(moto);
    componente.productoForm.precio = 25000000;

    componente.actualizarProducto();

    expect(servicio.actualizar).toHaveBeenCalledTimes(1);
    const [id, datos] = servicio.actualizar.mock.calls[0];
    expect(id).toBe(moto._id);
    expect(datos.get('precio')).toBe('25000000');
    expect(datos.has('imagen')).toBe(false);
    expect(componente.mostrarFormulario()).toBe(false);
    expect(servicio.getAll).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])('debería respetar la confirmación de borrado cuando es %s', (confirmado) => {
    vi.spyOn(window, 'confirm').mockReturnValue(confirmado);
    servicio.delete.mockReturnValue(of({}));
    fixture.detectChanges();

    html.querySelector<HTMLButtonElement>('tbody button.btn-danger')!.click();

    if (confirmado) {
      expect(servicio.delete).toHaveBeenCalledExactlyOnceWith(moto._id);
      expect(servicio.getAll).toHaveBeenCalledTimes(2);
    } else {
      expect(servicio.delete).not.toHaveBeenCalled();
      expect(servicio.getAll).toHaveBeenCalledTimes(1);
    }
  });

  it('debería conservar el listado anterior si falla una recarga', () => {
    const error = new Error('Catálogo no disponible');
    const registrarError = vi.spyOn(console, 'error').mockImplementation(() => {});
    servicio.getAll.mockReturnValueOnce(of([moto])).mockReturnValueOnce(throwError(() => error));
    fixture.detectChanges();

    componente.obtenerProductos();

    expect(componente.productos()).toEqual([moto]);
    expect(registrarError).toHaveBeenCalledWith('Error al cargar productos', error);
  });

  it.each([
    ['crear', 'Error al crear el producto'],
    ['editar', 'Error al actualizar el producto'],
  ] as const)('debería mantener el formulario abierto si falla el intento de %s', (modo, aviso) => {
    const error = new Error('No se pudo guardar');
    vi.spyOn(console, 'log').mockImplementation(() => {});
    servicio.crear.mockReturnValue(throwError(() => error));
    servicio.actualizar.mockReturnValue(throwError(() => error));

    if (modo === 'crear') {
      componente.prepararCrear();
      componente.productoForm = { ...moto };
      componente.selectedFile.set(new File(['imagen'], 'moto.png'));
      componente.crearProducto();
    } else {
      componente.seleccionarParaEditar(moto);
      componente.actualizarProducto();
    }

    expect(window.alert).toHaveBeenCalledExactlyOnceWith(aviso);
    expect(componente.mostrarFormulario()).toBe(true);
    expect(componente.productoForm.modelo).toBe(moto.modelo);
    expect(servicio.getAll).not.toHaveBeenCalled();
  });

  it('debería conservar la fila si el servicio rechaza el borrado', () => {
    const error = new Error('No se pudo eliminar');
    const registrarError = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    servicio.delete.mockReturnValue(throwError(() => error));
    fixture.detectChanges();

    html.querySelector<HTMLButtonElement>('tbody button.btn-danger')!.click();
    fixture.detectChanges();

    expect(servicio.getAll).toHaveBeenCalledTimes(1);
    expect(html.querySelector('tbody tr')?.textContent).toContain(moto.modelo);
    expect(registrarError).toHaveBeenCalledWith('Error al eliminar', error);
  });
});
