import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import path from 'node:path';

const guardarMarca = jest.fn();
const modeloMarcas = jest.fn();
modeloMarcas.find = jest.fn();
modeloMarcas.findById = jest.fn();
modeloMarcas.findByIdAndUpdate = jest.fn();
modeloMarcas.findByIdAndDelete = jest.fn();

const uploadImage = jest.fn();
const fs = { existsSync: jest.fn(), unlinkSync: jest.fn() };

jest.unstable_mockModule('../src/modelos/modeloMarcas.js', () => ({ default: modeloMarcas }));
jest.unstable_mockModule('../src/middlewares/resources.js', () => ({ uploadImage }));
jest.unstable_mockModule('fs', () => ({ default: fs }));

const { default: driverMarcas } = await import('../src/driver/driverMarcas.js');

describe('PRUEBA UNITARIA: driverMarcas', () => {
    const datosMarca = {
        nombre: 'Yamaha',
        paisOrigen: 'Japón',
        empresa: 'Yamaha Motor',
        descripcion: 'Fabricante de motocicletas',
    };
    const marca = { id: '1', ...datosMarca, imagen: 'yamaha.png' };
    let res;

    beforeEach(() => {
        jest.resetAllMocks();
        modeloMarcas.mockImplementation(() => ({ save: guardarMarca }));
        res = { json: jest.fn() };
    });

    test('crearMarca debe guardar los datos y el nombre de la imagen cargada', async () => {
        // Arrange (preparar)
        const req = { body: datosMarca, file: { filename: marca.imagen } };
        guardarMarca.mockResolvedValue(marca);

        // Act (actuar)
        await driverMarcas.crearMarca(req, res);
        const [, , despuesDeCargar] = uploadImage.mock.calls[0];
        await despuesDeCargar(null);

        // Assert (verificar)
        expect(uploadImage).toHaveBeenCalledWith(req, res, expect.any(Function));
        expect(modeloMarcas).toHaveBeenCalledWith({ ...datosMarca, imagen: marca.imagen });
        expect(guardarMarca).toHaveBeenCalledTimes(1);
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Marca creada.', datos: marca });
    });

    test('crearMarca debe informar el error de carga y evitar el guardado', async () => {
        // Arrange (preparar)
        const req = { body: datosMarca };
        const error = new Error('Imagen inválida');

        // Act (actuar)
        await driverMarcas.crearMarca(req, res);
        const [, , despuesDeCargar] = uploadImage.mock.calls[0];
        await despuesDeCargar(error);

        // Assert (verificar)
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Ocurrio un error cargando la imagen', datos: error });
        expect(guardarMarca).not.toHaveBeenCalled();
    });

    test('leerMarcas debe devolver la lista de marcas', async () => {
        // Arrange (preparar)
        modeloMarcas.find.mockResolvedValue([marca]);

        // Act (actuar)
        await driverMarcas.leerMarcas({}, res);

        // Assert (verificar)
        expect(modeloMarcas.find).toHaveBeenCalledTimes(1);
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Marcas encontradas', datos: [marca] });
    });

    test('leerMarca debe devolver la marca que corresponde al id', async () => {
        // Arrange (preparar)
        const req = { params: { id: marca.id } };
        modeloMarcas.findById.mockResolvedValue(marca);

        // Act (actuar)
        await driverMarcas.leerMarca(req, res);

        // Assert (verificar)
        expect(modeloMarcas.findById).toHaveBeenCalledWith(marca.id);
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Marca encontrada', datos: marca });
    });

    test('leerMarca debe informar si falla la consulta', async () => {
        // Arrange (preparar)
        const error = new Error('Falló la consulta');
        const req = { params: { id: marca.id } };
        modeloMarcas.findById.mockRejectedValue(error);

        // Act (actuar)
        await driverMarcas.leerMarca(req, res);

        // Assert (verificar)
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Ocurrió un error al buscar la marca', datos: error });
    });

    test('actualizarMarca debe conservar la imagen si no se carga una nueva', async () => {
        // Arrange (preparar)
        const req = { params: { id: marca.id }, body: { ...datosMarca, descripcion: 'Nueva descripción' } };
        const datosActualizados = { ...req.body, imagen: marca.imagen };
        const marcaActualizada = { id: marca.id, ...datosActualizados };
        modeloMarcas.findById.mockResolvedValue(marca);
        modeloMarcas.findByIdAndUpdate.mockResolvedValue(marcaActualizada);

        // Act (actuar)
        await driverMarcas.actualizarMarca(req, res);

        // Assert (verificar)
        expect(modeloMarcas.findById).toHaveBeenCalledWith(marca.id);
        expect(modeloMarcas.findByIdAndUpdate).toHaveBeenCalledWith(marca.id, datosActualizados, { new: true });
        expect(fs.unlinkSync).not.toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Marca actualizada', datos: marcaActualizada });
    });

    test('actualizarMarca debe retirar la imagen anterior al cargar una nueva', async () => {
        // Arrange (preparar)
        const req = { params: { id: marca.id }, body: datosMarca, file: { filename: 'yamaha-nueva.png' } };
        const datosActualizados = { ...datosMarca, imagen: req.file.filename };
        const marcaActualizada = { id: marca.id, ...datosActualizados };
        modeloMarcas.findById.mockResolvedValue(marca);
        modeloMarcas.findByIdAndUpdate.mockResolvedValue(marcaActualizada);
        fs.existsSync.mockReturnValue(true);

        // Act (actuar)
        await driverMarcas.actualizarMarca(req, res);

        // Assert (verificar)
        expect(fs.unlinkSync).toHaveBeenCalledWith(path.join('imagenes', marca.imagen));
        expect(modeloMarcas.findByIdAndUpdate).toHaveBeenCalledWith(marca.id, datosActualizados, { new: true });
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Marca actualizada', datos: marcaActualizada });
    });

    test('actualizarMarca debe retirar el archivo nuevo si no encuentra la marca', async () => {
        // Arrange (preparar)
        const req = { params: { id: marca.id }, body: datosMarca, file: { path: 'imagenes/nueva.png' } };
        modeloMarcas.findById.mockResolvedValue(null);

        // Act (actuar)
        await driverMarcas.actualizarMarca(req, res);

        // Assert (verificar)
        expect(fs.unlinkSync).toHaveBeenCalledWith(req.file.path);
        expect(modeloMarcas.findByIdAndUpdate).not.toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Marca no encontrada', datos: null });
    });

    test('eliminarMarca debe eliminar la marca y retirar su imagen', async () => {
        // Arrange (preparar)
        const req = { params: { id: marca.id } };
        modeloMarcas.findByIdAndDelete.mockResolvedValue(marca);
        fs.existsSync.mockReturnValue(true);

        // Act (actuar)
        await driverMarcas.eliminarMarca(req, res);

        // Assert (verificar)
        expect(modeloMarcas.findByIdAndDelete).toHaveBeenCalledWith(marca.id);
        expect(fs.unlinkSync).toHaveBeenCalledWith(path.join('imagenes', marca.imagen));
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Marca eliminada correctamente.', datos: null });
    });

    test('eliminarMarca debe informar si falla el borrado', async () => {
        // Arrange (preparar)
        const error = new Error('Falló el borrado');
        const req = { params: { id: marca.id } };
        modeloMarcas.findByIdAndDelete.mockRejectedValue(error);

        // Act (actuar)
        await driverMarcas.eliminarMarca(req, res);

        // Assert (verificar)
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Error al eliminar la marca', datos: error });
        expect(fs.unlinkSync).not.toHaveBeenCalled();
    });
});
