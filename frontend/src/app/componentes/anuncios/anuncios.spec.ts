import { TestBed } from '@angular/core/testing';

import { Anuncios } from './anuncios';

describe('Anuncios', () => {
  it('debería mostrar el aviso de próximas noticias de motocicletas', () => {
    TestBed.configureTestingModule({ imports: [Anuncios] });
    const fixture = TestBed.createComponent(Anuncios);

    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('main h2')?.textContent).toBe('Noticias');
    expect(html.querySelector('main p')?.textContent).toContain('Próximamente');
    expect(html.querySelector('main p')?.textContent).toContain('motocicletas');
  });
});
