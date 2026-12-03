import { describe, expect, test } from '@jest/globals';
import modeloMarcas from '../src/modelos/modeloMarcas.js';

describe('PRUEBA UNITARIA: modeloMarcas', () => {
    const marcaValida = {
        nombre: 'Yamaha',
        paisOrigen: 'Japón',
        empresa: 'Yamaha Motor',
        imagen: 'yamaha.png',
        descripcion: 'Fabricante de motocicletas',
    };

    test('debe validar una marca con todos sus campos', async () => {
        // Arrange (preparar)
        const marca = new modeloMarcas(marcaValida);

        // Act (actuar)
        const validacion = marca.validate();

        // Assert (verificar)
        await expect(validacion).resolves.toBeUndefined();
        expect(marca.toObject()).toMatchObject(marcaValida);
    });

    test.each(['nombre', 'paisOrigen', 'empresa', 'imagen', 'descripcion'])(
        'debe rechazar una marca si falta el campo obligatorio "%s"',
        async (campo) => {
            // Arrange (preparar)
            const marca = new modeloMarcas({ ...marcaValida, [campo]: undefined });

            // Act (actuar)
            const validacion = marca.validate();

            // Assert (verificar)
            await expect(validacion).rejects.toMatchObject({
                name: 'ValidationError',
                errors: {
                    [campo]: { kind: 'required' },
                },
            });
        }
    );

    test('debe quitar los espacios externos de nombre, paisOrigen, empresa y descripcion', async () => {
        // Arrange (preparar)
        const marca = new modeloMarcas({
            ...marcaValida,
            nombre: '  Yamaha  ',
            paisOrigen: '  Japón  ',
            empresa: '  Yamaha Motor  ',
            descripcion: '  Fabricante de motocicletas  ',
        });

        // Act (actuar)
        const validacion = marca.validate();

        // Assert (verificar)
        await expect(validacion).resolves.toBeUndefined();
        expect(marca.toObject()).toMatchObject(marcaValida);
    });
});
