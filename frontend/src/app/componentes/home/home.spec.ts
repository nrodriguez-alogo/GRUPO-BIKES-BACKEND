import { TestBed } from '@angular/core/testing';

import { Home } from './home';

describe('Home', () => {
  it('debería mostrar una novedad activa y los controles del carrusel', () => {
    TestBed.configureTestingModule({ imports: [Home] });
    const fixture = TestBed.createComponent(Home);

    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    const carrusel = html.querySelector('#carouselExampleCaptions');
    expect(carrusel?.querySelectorAll('.carousel-item.active')).toHaveLength(1);
    expect(carrusel?.querySelector('.carousel-item.active h1')?.textContent).toContain('Ducati Monster');
    const controles = carrusel?.querySelectorAll('button[data-bs-slide]');
    expect(Array.from(controles ?? [], (boton) => boton.getAttribute('data-bs-slide'))).toEqual(['prev', 'next']);
  });
});
