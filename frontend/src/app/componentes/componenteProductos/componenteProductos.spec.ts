import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ComponenteProductos } from './componenteProductos';

describe('ComponenteProductos', () => {
  let component: ComponenteProductos;
  let fixture: ComponentFixture<ComponenteProductos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComponenteProductos],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponenteProductos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
