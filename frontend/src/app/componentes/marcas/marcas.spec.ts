import { TestBed } from '@angular/core/testing';

import { Marcas } from './marcas';

describe('Marcas', () => {
  it('debería mostrar fichas de marcas destacadas con nombre y logo accesible', () => {
    TestBed.configureTestingModule({ imports: [Marcas] });
    const fixture = TestBed.createComponent(Marcas);

    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('h2')?.textContent).toBe('Marcas destacadas');
    const fichas = Array.from(html.querySelectorAll('.card'));
    const nombres = fichas.map((ficha) => ficha.querySelector('.card-title')?.textContent?.trim());
    expect(nombres).toEqual(expect.arrayContaining(['Yamaha', 'Honda', 'Kawasaki']));
    for (const ficha of fichas) {
      const nombre = ficha.querySelector('.card-title')?.textContent?.trim();
      expect(nombre).toBeTruthy();
      expect(ficha.querySelector('img')?.alt).toBe('Logo ' + nombre);
    }
  });
});
