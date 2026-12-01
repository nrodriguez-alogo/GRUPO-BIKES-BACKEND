import { expect, jest } from '@jest/globals';

const mockModeloUsuarios = jest.fn();
mockModeloUsuarios.findOne = jest.fn();

jest.unstable_mockModule('../src/modelos/modeloUsuarios.js',()=>({
    default:mockModeloUsuarios,
}));

const mockCompare = jest.fn();
jest.unstable_mockModule('bcrypt',()=>({
    default:{ compare: mockCompare },
}));

const mockGenerarToken = jest.fn();
const mockVerificarToken = jest.fn();
jest.unstable_mockModule('../src/ayudas/funciones.js',()=>({
    generarToken: mockGenerarToken,
    verificarToken: mockVerificarToken,
}));

const {default: modeloUsuarios} = await import('../src/modelos/modeloUsuarios.js');
const {default: driverLogin} = await import('../src/driver/driverLogin.js');


describe ('PRUEBA UNITARIA: driverLogin', ()=>{
    beforeEach (()=>{
        jest.clearAllMocks();
        modeloUsuarios.findOne.mockReset();
        mockCompare.mockReset();
        mockGenerarToken.mockReset();
        mockVerificarToken.mockReset();
    });

//Prueba 1 login correcto
    test('login debe responder mensaje: "Bienvenido" y el token si el usuario y la contrasena son correctos', async()=>{
        //Arrange (preparar)
        const usuarioFalso = {
            _id: '1',
            nombre: 'Natalia',
            correo: 'natalia@correo.com',
            contrasena: 'contrasena123*',
            imagen: 'natalia.jpeg',
            rol: 'usuario'
        };
        modeloUsuarios.findOne.mockResolvedValue(usuarioFalso);
        mockCompare.mockResolvedValue(true);
        mockGenerarToken.mockResolvedValue('tokenFalso');

        const req = { body: { username: 'natalia@correo.com', contrasena: '123456' } };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };

        //Act (actuar)
        await driverLogin.login(req, res);

        //Assert (verificar)
        expect(modeloUsuarios.findOne).toHaveBeenCalledWith({ correo: 'natalia@correo.com' });
        expect(mockCompare).toHaveBeenCalledWith('123456', 'contrasena123*');
        expect(mockGenerarToken).toHaveBeenCalledWith({
            id: '1',
            nombre: 'Natalia',
            imagen: 'natalia.jpeg',
            rol: 'usuario',
        });
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'Bienvenido Natalia',
            datos: 'tokenFalso',
            resultado: 'bien'
        });
    });

//Prueba 2 login contrasena incorrecta
    test('login debe responder mensaje: "Contrasena incorrecta" si la contrasena ingresada es incorrecta', async()=>{
        //Arrange (preparar)
        const usuarioFalso = { _id: '1', nombre: 'Natalia', correo: 'natalia@correo.com', contrasena: 'contrasena123*' };
        modeloUsuarios.findOne.mockResolvedValue(usuarioFalso);
        mockCompare.mockResolvedValue(false);

        const req = { body: { username: 'natalia@correo.com', contrasena: 'incorrecta' } };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };

        //Act (actuar)
        await driverLogin.login(req, res);

        //Assert (verificar)
        expect(mockGenerarToken).not.toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'Contrasena o usuario incorrecto',
            datos: null,
        });
    });

//Prueba 3 login usuario no existe
    test('login debe responder mensaje: "Error al iniciar sesion" si el usuario no existe', async()=>{
        //Arrange (preparar)
        modeloUsuarios.findOne.mockResolvedValue(null);

        const req = { body: { username: 'noexiste@correo.com', contrasena: '123456' } };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };

        //Act (actuar)
        await driverLogin.login(req, res);

        //Assert (verificar)
        expect(mockCompare).not.toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'Error al logear',
            datos: expect.any(String),
        });
    });

//Prueba 4 login (catch)
    test('login debe responder mensaje: "Error al iniciar sesión" si falla la base de datos', async()=>{
        //Arrange (preparar)
        const errorSimulado = new Error('Fallo al buscar el usuario');
        //Rejected para el catch
        modeloUsuarios.findOne.mockRejectedValue(errorSimulado);

        const req = { body: { username: 'natalia@correo.com', contrasena: '123456' } };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };

        //Act (actuar)
        await driverLogin.login(req, res);

        //Assert (verificar)
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'Error al logear',
            //En el driver. "error.message"
            datos: errorSimulado.message,
        });
    });

//Prueba 5 validarToken correcto
    test('validarToken debe responder mensaje: "Token valido" si el token es correcto', async()=>{
        //Arrange (preparar)
        const tokenDecodificado = { id: '1', nombre: 'Natalia', rol: 'usuario' };
        mockVerificarToken.mockResolvedValue(tokenDecodificado);

        const req = { params: { token: 'tokenFalso' } };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };

        //Act (actuar)
        await driverLogin.validarToken(req, res);

        //Assert (verificar)
        expect(mockVerificarToken).toHaveBeenCalledWith('tokenFalso');
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'Token valido',
            datos: tokenDecodificado,
        });
    });


//Prueba 6 validarToken (catch) - salta al catch cuando el token es el incorrecto
    test('validarToken debe responder mensaje: "Ocurrio un error al validar el token"', async()=>{
        //Arrange (preparar)
        const errorToken = new Error('jwt expired');
        mockVerificarToken.mockRejectedValue(errorToken);

        const req = { params: { token: 'tokenVencido' } };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };

        //Act (actuar)
        await driverLogin.validarToken(req, res);

        //Assert (verificar)
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'Ocurrio un error al validar el token',
            datos: errorToken.message,
        });
    });

});