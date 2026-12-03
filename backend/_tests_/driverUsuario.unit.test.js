import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import path from 'node:path';

const guardarUsuario = jest.fn();
const modeloUsuarios = jest.fn();
modeloUsuarios.find = jest.fn();
modeloUsuarios.findById = jest.fn();
modeloUsuarios.findByIdAndUpdate = jest.fn();
modeloUsuarios.findByIdAndDelete = jest.fn();
modeloUsuarios.findOne = jest.fn();

const uploadImage = jest.fn();
const hash = jest.fn();
const sendMail = jest.fn();
const createTransport = jest.fn();
const fs = { existsSync: jest.fn(), unlinkSync: jest.fn() };

jest.unstable_mockModule('../src/modelos/modeloUsuarios.js', () => ({ default: modeloUsuarios }));
jest.unstable_mockModule('../src/middlewares/resources.js', () => ({ uploadImage }));
jest.unstable_mockModule('bcrypt', () => ({ default: { hash } }));
jest.unstable_mockModule('nodemailer', () => ({ default: { createTransport } }));
jest.unstable_mockModule('fs', () => ({ default: fs }));

const { default: driverUsuario, olvidarContrasena } = await import('../src/driver/driverUsuario.js');

describe('PRUEBA UNITARIA: driverUsuario', () => {
    const usuario = {
        _id: '1',
        nombre: 'Natalia',
        correo: 'natalia@correo.com',
        contrasena: 'hash-simulado',
        rol: 'usuario',
        imagen: 'imagenes/usuarios/default-user.svg',
    };

    let res;

    beforeEach(() => {
        jest.resetAllMocks();
        modeloUsuarios.mockImplementation(() => ({ save: guardarUsuario }));
        createTransport.mockReturnValue({ sendMail });
        res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    });

    test.each([
        [undefined, usuario.imagen],
        [{ filename: 'natalia.png' }, 'imagenes/natalia.png'],
    ])('crearUsuario debe guardar el hash y la imagen correspondiente con archivo %p', async (file, imagen) => {
        // Arrange (preparar)
        const contrasena = 'ClaveDePrueba123';
        const req = { body: { nombre: usuario.nombre, correo: usuario.correo, contrasena }, file };
        const usuarioGuardado = { ...usuario, imagen };
        hash.mockResolvedValue(usuario.contrasena);
        guardarUsuario.mockResolvedValue(usuarioGuardado);

        // Act (actuar)
        const log = jest.spyOn(console, 'log').mockImplementation(() => {});
        try {
            await driverUsuario.crearUsuario(req, res);
            const [, , despuesDeCargar] = uploadImage.mock.calls[0];
            await despuesDeCargar(null);
        } finally {
            log.mockRestore();
        }

        // Assert (verificar)
        expect(uploadImage).toHaveBeenCalledWith(req, res, expect.any(Function));
        expect(hash).toHaveBeenCalledWith(contrasena, 10);
        expect(modeloUsuarios).toHaveBeenCalledWith({
            nombre: usuario.nombre,
            correo: usuario.correo,
            contrasena: usuario.contrasena,
            rol: 'usuario',
            imagen,
        });
        expect(guardarUsuario).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'usuario creado exitosamente',
            datos: usuarioGuardado,
        });
    });

    test('crearUsuario debe responder 400 si falla la carga de la imagen', async () => {
        // Arrange (preparar)
        const error = new Error('Imagen inválida');
        const req = { body: {} };

        // Act (actuar)
        await driverUsuario.crearUsuario(req, res);
        const [, , despuesDeCargar] = uploadImage.mock.calls[0];
        await despuesDeCargar(error);

        // Assert (verificar)
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'ocurrio error al cargar la imagen',
            datos: error,
        });
        expect(guardarUsuario).not.toHaveBeenCalled();
    });

    test('leerUsuario debe responder 200 con la lista de usuarios', async () => {
        // Arrange (preparar)
        modeloUsuarios.find.mockResolvedValue([usuario]);

        // Act (actuar)
        await driverUsuario.leerUsuario({}, res);

        // Assert (verificar)
        expect(modeloUsuarios.find).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'usuario encontrado exitosamente',
            datos: [usuario],
        });
    });

    test('leerUsuario debe responder 500 si falla la consulta de usuarios', async () => {
        // Arrange (preparar)
        const error = new Error('Falló la consulta');
        modeloUsuarios.find.mockRejectedValue(error);

        // Act (actuar)
        await driverUsuario.leerUsuario({}, res);

        // Assert (verificar)
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'error buscando el usuario (posiblemente no existe o esta mal escrita)',
            datos: error.message,
        });
    });

    test.each([
        [usuario, 200, { mensaje: 'usuario encontrado :v', datos: usuario }],
        [null, 404, { mensaje: 'usuario definitivamente no encontrado xd' }],
    ])('leerUsuarioId con resultado %p debe responder %i', async (resultado, estado, respuesta) => {
        // Arrange (preparar)
        modeloUsuarios.findById.mockResolvedValue(resultado);
        const req = { params: { id: usuario._id } };

        // Act (actuar)
        await driverUsuario.leerUsuarioId(req, res);

        // Assert (verificar)
        expect(modeloUsuarios.findById).toHaveBeenCalledWith(usuario._id);
        expect(res.status).toHaveBeenCalledWith(estado);
        expect(res.json).toHaveBeenCalledWith(respuesta);
    });

    test('leerUsuarioId debe responder 500 si falla la consulta', async () => {
        // Arrange (preparar)
        const error = new Error('Falló la consulta');
        modeloUsuarios.findById.mockRejectedValue(error);
        const req = { params: { id: usuario._id } };

        // Act (actuar)
        await driverUsuario.leerUsuarioId(req, res);

        // Assert (verificar)
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'error buscando el ID (posiblemente no existe o esta mal escrita)',
            datos: error.message,
        });
    });

    test('actualizarUsuario debe conservar los datos que no se enviaron', async () => {
        // Arrange (preparar)
        const { _id, ...datosUsuario } = usuario;
        const req = { params: { id: _id }, body: { nombre: 'Natalia Pérez' } };
        const datosActualizados = { ...datosUsuario, nombre: 'Natalia Pérez' };
        const usuarioActualizado = { _id, ...datosActualizados };
        modeloUsuarios.findById.mockResolvedValue(usuario);
        modeloUsuarios.findByIdAndUpdate.mockResolvedValue(usuarioActualizado);

        // Act (actuar)
        await driverUsuario.actualizarUsuario(req, res);
        const [, , despuesDeCargar] = uploadImage.mock.calls[0];
        await despuesDeCargar(null);

        // Assert (verificar)
        expect(modeloUsuarios.findById).toHaveBeenCalledWith(_id);
        expect(modeloUsuarios.findByIdAndUpdate).toHaveBeenCalledWith(
            _id, datosActualizados, expect.objectContaining({ new: true })
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'usuario actializado', datos: usuarioActualizado });
    });

    test('actualizarUsuario debe reemplazar la imagen anterior al cargar una nueva', async () => {
        // Arrange (preparar)
        const usuarioExistente = { ...usuario, imagen: 'anterior.png' };
        const req = { params: { id: usuario._id }, body: {}, file: { filename: 'nueva.png' } };
        const usuarioActualizado = { ...usuarioExistente, imagen: req.file.filename };
        const rutaAnterior = path.join('imagenes', usuarioExistente.imagen);
        modeloUsuarios.findById.mockResolvedValue(usuarioExistente);
        modeloUsuarios.findByIdAndUpdate.mockResolvedValue(usuarioActualizado);
        fs.existsSync.mockReturnValue(true);

        // Act (actuar)
        await driverUsuario.actualizarUsuario(req, res);
        const [, , despuesDeCargar] = uploadImage.mock.calls[0];
        await despuesDeCargar(null);

        // Assert (verificar)
        expect(fs.existsSync).toHaveBeenCalledWith(rutaAnterior);
        expect(fs.unlinkSync).toHaveBeenCalledWith(rutaAnterior);
        expect(modeloUsuarios.findByIdAndUpdate).toHaveBeenCalledWith(
            usuario._id,
            expect.objectContaining({ imagen: req.file.filename }),
            expect.objectContaining({ new: true })
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'usuario actializado',
            datos: usuarioActualizado,
        });
    });

    test('actualizarUsuario debe responder 400 si falla la carga de la imagen', async () => {
        // Arrange (preparar)
        const error = new Error('Imagen inválida');
        const req = { params: { id: usuario._id }, body: {} };

        // Act (actuar)
        await driverUsuario.actualizarUsuario(req, res);
        const [, , despuesDeCargar] = uploadImage.mock.calls[0];
        await despuesDeCargar(error);

        // Assert (verificar)
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            mensaje: 'error actaulizando el usuario, verifique',
            datos: error,
        });
        expect(modeloUsuarios.findByIdAndUpdate).not.toHaveBeenCalled();
    });

    test('actualizarUsuario debe responder 404 y retirar el archivo nuevo si el usuario no existe', async () => {
        // Arrange (preparar)
        const req = { params: { id: usuario._id }, body: {}, file: { path: 'imagenes/nueva.png' } };
        modeloUsuarios.findById.mockResolvedValue(null);

        // Act (actuar)
        await driverUsuario.actualizarUsuario(req, res);
        const [, , despuesDeCargar] = uploadImage.mock.calls[0];
        await despuesDeCargar(null);

        // Assert (verificar)
        expect(fs.unlinkSync).toHaveBeenCalledWith(req.file.path);
        expect(modeloUsuarios.findByIdAndUpdate).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'usuario no encontrado' });
    });

    test.each([
        [usuario, 200, { mensaje: 'elminado usuario correctametne', datos: null }],
        [null, 404, { mensaje: 'usuario no encontrado' }],
    ])('borrarUsuario con resultado %p debe responder %i', async (resultado, estado, respuesta) => {
        // Arrange (preparar)
        modeloUsuarios.findByIdAndDelete.mockResolvedValue(resultado);
        const req = { params: { id: usuario._id } };

        // Act (actuar)
        await driverUsuario.borrarUsuario(req, res);

        // Assert (verificar)
        expect(modeloUsuarios.findByIdAndDelete).toHaveBeenCalledWith(usuario._id);
        expect(fs.unlinkSync).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(estado);
        expect(res.json).toHaveBeenCalledWith(respuesta);
    });

    test('olvidarContrasena debe guardar el hash de la clave temporal y enviar el correo', async () => {
        // Arrange (preparar)
        const usuarioEncontrado = { ...usuario, save: guardarUsuario };
        const req = { body: { correo: usuario.correo } };
        modeloUsuarios.findOne.mockResolvedValue(usuarioEncontrado);
        hash.mockResolvedValue('hash-temporal');

        // Act (actuar)
        await olvidarContrasena(req, res);

        // Assert (verificar)
        const [claveTemporal] = hash.mock.calls[0];
        expect(modeloUsuarios.findOne).toHaveBeenCalledWith({ correo: usuario.correo });
        expect(hash).toHaveBeenCalledWith(expect.stringMatching(/^[a-f0-9]{12}$/), 10);
        expect(usuarioEncontrado.contrasena).toBe('hash-temporal');
        expect(guardarUsuario).toHaveBeenCalledTimes(1);
        expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
            to: usuario.correo,
            text: expect.stringContaining(claveTemporal),
        }));
        expect(res.json).toHaveBeenCalledWith({
            resultado: 'fine',
            mensaje: 'Se ha enviado una nueva contraseña al correo registrado',
        });
    });

    test('olvidarContrasena debe informar que el correo no está registrado', async () => {
        // Arrange (preparar)
        const req = { body: { correo: usuario.correo } };
        modeloUsuarios.findOne.mockResolvedValue(null);

        // Act (actuar)
        await olvidarContrasena(req, res);

        // Assert (verificar)
        expect(res.json).toHaveBeenCalledWith({
            resultado: 'mistake',
            mensaje: 'El correo ingresado no se encuentra en la base de datos',
            data: null,
        });
        expect(guardarUsuario).not.toHaveBeenCalled();
        expect(sendMail).not.toHaveBeenCalled();
    });
});
