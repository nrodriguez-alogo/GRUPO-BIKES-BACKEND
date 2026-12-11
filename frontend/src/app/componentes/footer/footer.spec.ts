import { TestBed } from '@angular/core/testing';

import { Footer } from './footer';

describe('Footer', () => {
  it('debería mostrar los enlaces de contacto por correo y teléfono', () => {
    TestBed.configureTestingModule({ imports: [Footer] });
    const fixture = TestBed.createComponent(Footer);

    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    const correo = html.querySelector<HTMLAnchorElement>('footer a[href^="mailto:"]');
    const telefono = html.querySelector<HTMLAnchorElement>('footer a[href^="tel:"]');
    expect(correo?.getAttribute('href')).toBe('mailto:grupobikes@xweb.co');
    expect(telefono?.getAttribute('href')).toBe('tel:+6011234567');
  });
});
