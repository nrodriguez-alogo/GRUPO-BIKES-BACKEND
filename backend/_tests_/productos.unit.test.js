import { expect, jest } from '@jest/globals';

const mockSave = jest.fn();
const mockModeloProductos = jest.fn().mockImplementation((datos)=>({
    ...datos,
    save: mockSave,
}));

mockModeloProductos.find = jest.fn();
mockModeloProductos.findById = jest.fn();
mockModeloProductos.findByIdAndUpdate = jest.fn();
mockModeloProductos.findByIdAndDelete = jest.fn();

jest.unstable_mockModule('../src/modelos/modeloProductos.js',()=>({
    default:mockModeloProductos,
}));
//Adicionado
const mockUploadSingleImage = jest.fn((req, res, cb)=>{
    cb(null);
})
jest.unstable_mockModule('../src/middlewares/resources.js', ()=>({
    uploadSingleImage:mockUploadSingleImage,//Revisar
    uploadUserImage:jest.fn(),
    uploadImage:jest.fn(),
}));

const {default: modeloProductos} = await import('../src/modelos/modeloProductos.js');
const {default: driverProductos} = await import('../src/driver/driverProductos.js');


describe ('PRUEBA UNITARIA: driverProductos', ()=>{
    beforeEach (()=>{
    jest.clearAllMocks();
    //Nuevo. clearAllMocks no borra los valores configurados con mockResolvedValue
        modeloProductos.find.mockReset();
        modeloProductos.findById.mockReset();
        modeloProductos.findByIdAndUpdate.mockReset();
        modeloProductos.findByIdAndDelete.mockReset();
        mockSave.mockReset();
    });
//Prueba 1 de leerProductos
    test('leerProductos debe responder mensaje: "Productos encontrados correctamente" ', async()=>{
        //Arrange (preparar)
        const productosFalsos = [
            {_id:'1', marca: 'Yamaha', modelo: 2025, precio: 8000000},
        ];
        
        modeloProductos.find.mockResolvedValue(productosFalsos);
        const req = {query: {}};
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        }; 

        //Act (actuar)
        await driverProductos.leerProductos(req, res);

        //Assert (verificar)
        expect(modeloProductos.find).toHaveBeenCalledTimes(1);
        expect (res.json).toHaveBeenCalledWith({
            mensaje: 'Productos encontrados correctamente',
            datos: productosFalsos
            });
        });

//Prueba 2 de leerProductos (catch)


    test('leerProductos debe responder error si falla la base de datos', async () => {
    // Arrange (preparar)
    const errorSimulado = new Error('Fallo al leer los productos');
    modeloProductos.find.mockRejectedValue(errorSimulado);

    const req = { query: {} };
    const res = {
    //Línea necesaria al utilizar "status"
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };
    // Act (actuar)
    await driverProductos.leerProductos(req, res);

    // Assert (verificar)
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Error al obtener los productos',
        datos: errorSimulado.message,
    });
});

//Prueba 3 de leerProductos por ID

test('leerProductoId debe responder mensaje: "Productos encontrados correctamente"', async () => {
    // Arrange (preparar)
    const productoFalso = { _id: '1', marca: 'Yamaha', modelo: 2025, precio: 8000000 };
    modeloProductos.findById.mockResolvedValue(productoFalso);

    const req = { params: { id: '1' } };
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };

    // Act (actuar)
    await driverProductos.leerProductoId(req, res);

    // Assert /verificar)
    expect(modeloProductos.findById).toHaveBeenCalledWith('1');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Producto encontrado',
        datos: productoFalso,
    });
});

//Prueba 4 de leerProductos por ID producto no encontrado 404

test('leerProductos por ID debe responder "Producto no encontrado"', async () => {
    // Arrange (preparar)
    modeloProductos.findById.mockResolvedValue(null);
    const req = { params: { id: '2' } };
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
        };

    // Act (actuar)
    await driverProductos.leerProductoId(req, res);

// Assert (verificar)
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Producto no encontrado',
    });
});

//Prueba 5 de leerProductos por ID (catch)

test('leerProductoId debe responder: "Error al buscar el producto" fallo de conexión', async () => {
    // Arrange (preparar)
    const errorSimuladoId = new Error('Fallo al encontrar el producto');
    //Rejected para el catch
    modeloProductos.findById.mockRejectedValue(errorSimuladoId);

    const req = { params: { id: '1' } };
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };

    // Act (actuar)
    await driverProductos.leerProductoId(req, res);

    // Assert (verificar)
    expect(modeloProductos.findById).toHaveBeenCalledWith('1');
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Error al buscar el producto',
        //En el driver. "error.message"
        datos: errorSimuladoId.message,
    });
});

//Prueba 6 borrarProducto por ID

test('borrarProducto debe responder mensaje: "Producto eliminado correctamente."', async () => {
     // Arrange (preparar)
    const borrarProducto = { _id: '1', marca: 'Yamaha', modelo: 2025, precio: 8000000 };
    modeloProductos.findByIdAndDelete.mockResolvedValue(borrarProducto);

    const req = { params: { id: '1' } };
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };
    // Act (actuar)
    await driverProductos.borrarProducto(req, res);
    // Assert /verificar)
    expect(modeloProductos.findByIdAndDelete).toHaveBeenCalledWith('1');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Producto eliminado correctamente.',
        datos: null,
    });
});

//Prueba 7 borrarProducto por ID (Catch)
test('borrarProducto debe responder: "Error al eliminar el producto" si falla la bd', async()=>{
    //Arrange (preparar)
    const errorAlBorrar = new Error('Error al eliminar el producto');
    //Rejected para el catch
    modeloProductos.findByIdAndDelete.mockRejectedValue(errorAlBorrar);
    const req = {params: {id:'1'}};
    const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
    };

      //Act (actuar)

        await driverProductos.borrarProducto(req, res);

        //Assert (verificar)

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Error al eliminar el producto',
        //En el driver. "error.message"
        datos: errorAlBorrar.message,
    });
        });

//Prueba 8 actualizarProducto por ID
test('actualizarProducto por ID debe actualizar y devolver: "Producto actualizado correctamente"', async()=>{
    //Arrange (preparar)
    const productoViejo = { _id: '1', marca: 'Yamaha', modelo: 2025, precio: 8000000 };
    const productoNuevo = { marca: 'Susuki', precio: 9000000 };
        
    const actualizacion = { _id: '1', marca: 'Susuki', modelo: 2025, precio: 9000000 };

        modeloProductos.findById.mockResolvedValue(productoViejo);
        modeloProductos.findByIdAndUpdate.mockResolvedValue(actualizacion);

    const req = {params: {id:'1'}, body:productoNuevo};
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };
    //Sugerido
    const respondido = new Promise((resolve) => {
            res.json.mockImplementation(() => resolve());
        });

    //Act (actuar)
    await driverProductos.actualizarProducto(req, res);
    //Await del "sugerido"
    await respondido;

    //Assert (verificar)
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Producto actualizado correctamente',
        datos: actualizacion,
        
        });
    });

    //Prueba 9 actualizarProducto por ID con imagen
test('actualizarProducto por ID debe actualizar el producto con imagen y "Producto actualizado correctamente"', async()=>{
    // Arrange (preparar)
    const productoAnterior = { _id: '1', marca: 'Yamaha', modelo: 2025, precio: 8000000 };
    const productoNuevo2 = { marca: 'Ducati', modelo: 2025, descripcion: 'nueva Ducati', color: 'azul', categoria: 'nueva', precio: 90000000, estado: 'nueva', cilindraje: 901,
    };
    const imagenNueva = {
        filename: 'Ducati.jpg'
    };
    const productoActualizado = {
        _id: '1',
        ...productoNuevo2,
        imagen: imagenNueva.filename
        };
        modeloProductos.findById.mockResolvedValue(productoAnterior);
        modeloProductos.findByIdAndUpdate.mockResolvedValue(productoActualizado);
        const req = {
            params: { id: '1'},
            body: productoNuevo2,
            file: imagenNueva
            };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };
        //Sugerida
        const respondido = new Promise((resolve) => {
        res.json.mockImplementation(() => resolve());
    });
        //Act /actuar)
        await driverProductos.actualizarProducto(req,res);
        //Sugerida
        await respondido; 
        //Assert (verificar)
        expect(modeloProductos.findById).toHaveBeenCalledWith('1');
        //Sugerido
        expect (modeloProductos.findByIdAndUpdate).toHaveBeenCalledWith ('1',
        {...productoNuevo2, imagen: 'Ducati.jpg'},
        {new: true, runValidators: true}
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Producto actualizado correctamente',
        datos: productoActualizado,
        });

    });
// Prueba 10 crearProducto
test('crearProducto se debe crear un producto y devolver: "Producto creado satisfactoriamente"', async ()=>{
    //Arrange (preparar)
    const newData = {
    marca: 'Kawasaki',
    modelo: '2026',
    descripcion: 'nueva Kawasaki',
    color: 'verde',
    categoria: 'nueva',
    precio: 115000000,
    estado: 'nueva',
    cilindraje: '1000'
        };

    const productoCreado = {
        _id: '3',
        ...newData,
        imagen: 'kawasaki.jpeg'

        };
    mockSave.mockResolvedValue(productoCreado);
        
    const req = {
        body: newData,
        file: {filename:'kawasaki.jpeg'}
        };

    const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };

     // Act (actuar)
    await driverProductos.crearProducto(req, res);
        
    // Assert (verificar)
    expect(mockUploadSingleImage).toHaveBeenCalledTimes(1);
    expect(mockSave).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Producto creado satisfactoriamente',
        datos: productoCreado,
        });
    });

// prueba 11 crear producto (catch)
test('crearProducto debe responder 500 si ocurre un error inesperado y responder: "Ocurrió un error al crear el producto"', async ()=>{
    //Arrange (preparar) 
    const errorSimulado = new Error('Ocurrió un error al crear el producto');
    mockUploadSingleImage.mockImplementationOnce(()=>{
        throw errorSimulado;
    });
    const req ={body: {}};
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };
    //act (actuar)
    await driverProductos.crearProducto(req , res);
    //Assert (verificar)
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Ocurrió un error al crear el producto',
        //En el driver. "error.message"
        datos: errorSimulado.message,
        });
});
//prueba 12 crearProducto imagen (catch)
test('crearProducto debe responder 400 y responder: "Ocurrió un error al cargar la imagen"', async()=>{
    //Arrange (preparar)
    const errorImagen = new Error('Error al cargar la imagen')
    mockUploadSingleImage.mockImplementationOnce((req , res, callback)=>{
        callback(errorImagen);
    });
    const req ={ body: { marca: 'kawasaki', modelo: '2026'},
    };
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };
    //Act (actuar)
    await driverProductos.crearProducto(req, res);
    //Assert (verificar)
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Ocurrió un error al cargar la imagen',
        datos: errorImagen,
        });
    
    });

    //Prueba 13 actualizarProducto falla la carga de la imagen

    test('actualizarProducto debe responder 400 y "Error al procesar la imagen" si falla la carga de la imagen', async()=>{
    //Arrange (preparar)
    const errorImagen = new Error('Archivo demasiado grande');
    mockUploadSingleImage.mockImplementationOnce((req, res, callback)=>{
        callback(errorImagen);
    });
    const req = { params: { id: '1' }, body: { marca: 'Ducati' } };
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };
    const respondido = new Promise((resolve) => {
        res.json.mockImplementation(() => resolve());
    });

    //Act (actuar)
    await driverProductos.actualizarProducto(req, res);
    await respondido;

    //Assert (verificar)
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Error al procesar la imagen',
        datos: errorImagen,
    });
    expect(modeloProductos.findById).not.toHaveBeenCalled();
});

//Prueba 14 actualizarProducto no existe

test('actualizarProducto debe responder 404 y "Producto no encontrado" si el producto no existe', async()=>{
    //Arrange (preparar)
    modeloProductos.findById.mockResolvedValue(null);
    const req = { params: { id: '999' }, body: { marca: 'Ducati' } };
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };
    const respondido = new Promise((resolve) => {
        res.json.mockImplementation(() => resolve());
    });

    //Act (actuar)
    await driverProductos.actualizarProducto(req, res);
    await respondido;

    //Assert (verificar)
    expect(modeloProductos.findById).toHaveBeenCalledWith('999');
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Producto no encontrado',
    });
    expect(modeloProductos.findByIdAndUpdate).not.toHaveBeenCalled();
});

//Prueba 15 borrarProducto no existe

test('borrarProducto debe responder 404 y "Producto no encontrado para eliminar." si el producto no existe', async()=>{
    //Arrange (preparar)
    modeloProductos.findByIdAndDelete.mockResolvedValue(null);
    const req = { params: { id: '999' } };
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
    };

    //Act (actuar)
    await driverProductos.borrarProducto(req, res);

    //Assert (verificar)
    expect(modeloProductos.findByIdAndDelete).toHaveBeenCalledWith('999');
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
        mensaje: 'Producto no encontrado para eliminar.',
    });
});

});
