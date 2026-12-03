import jwt from 'jsonwebtoken';
import { generarToken, verificarToken } from '../src/ayudas/funciones.js';


const CLAVE = 'keysecret';

describe('generarToken', () => {
    test('generarToken debe resolver con un token JWT que contiene el payload', async () => {
        // Arrange
        const payload = { id: '1', correo: 'usuario@correo.com' };
        // Act
        const token = await generarToken(payload);
        // Assert
        expect(typeof token).toBe('string');
        expect(token.split('.')).toHaveLength(3);
        expect(jwt.verify(token, CLAVE)).toMatchObject(payload);
    });

    test('verificarToken debe resolver con el payload cuando el token es válido', async () => {
        // Arrange
        const payload = { id: '1', correo: 'usuario@correo.com' };
        const token = jwt.sign(payload, CLAVE, { expiresIn: '1h' });
        // Act
        const validar = await verificarToken(token);
        // Assert
        expect(validar).toMatchObject({ id: '1', correo: 'usuario@correo.com' });
    });

});