import { expect, jest } from '@jest/globals';

const {default: modeloUsuarios} = await import('../src/modelos/modeloUsuarios.js');


describe ('PRUEBA UNITARIA: modeloUsuarios', ()=>{
    beforeEach (()=>{
        jest.clearAllMocks();
    });

    //Datos válidos que se reutilizan en las pruebas
    const usuarioValido = {
        nombre: 'Natalia',
        correo: 'natalia@correo.com',
        contrasena: 'Clave123*',
    };

//Prueba 1 usuario válido
    test('modeloUsuarios debe crear un usuario', async()=>{
        //Arrange (preparar)
        const usuario = new modeloUsuarios(usuarioValido);

        //Act (actuar)
        const error = await usuario.validate().catch((e)=>e);

        //Assert (verificar)
        expect(error).toBeUndefined();
        expect(usuario.nombre).toBe('Natalia');
        expect(usuario.correo).toBe('natalia@correo.com');
    });

//Prueba 2 valores por defecto
    test('modeloUsuarios debe asignar imagen y rol por defecto si no se envían', async()=>{
        //Arrange (preparar)
        const usuario = new modeloUsuarios(usuarioValido);

        //Act (actuar)
        const error = await usuario.validate().catch((e)=>e);

        //Assert (verificar)
        expect(error).toBeUndefined();
        expect(usuario.imagen).toBe('imagenes/usuarios/default-user.svg');
        expect(usuario.rol).toBe('usuario');
    });

//Prueba 3 campos obligatorios
    test('modeloUsuarios debe responder error si faltan nombre, correo y contrasena', async()=>{
        //Arrange (preparar)
        const usuario = new modeloUsuarios({});

        //Act (actuar)
        const error = await usuario.validate().catch((e)=>e);

        //Assert (verificar)
        expect(error.errors.nombre).toBeDefined();
        expect(error.errors.correo).toBeDefined();
        expect(error.errors.contrasena).toBeDefined();
    });

//Prueba 4 correo inválido
    test('modeloUsuarios debe responder error: "correo invalido" si el correo no tiene formato válido', async()=>{
        //Arrange (preparar)
        const usuario = new modeloUsuarios({...usuarioValido, correo: 'natalia.correo.com'});

        //Act (actuar)
        const error = await usuario.validate().catch((e)=>e);

        //Assert (verificar)
        expect(error.errors.correo.message).toBe('correo invalido');
    });

//Prueba 5 contrasena inválida
    test('modeloUsuarios debe responder error: "contrasena invalida" si la contrasena tiene espacios', async()=>{
        //Arrange (preparar)
        const usuario = new modeloUsuarios({...usuarioValido, contrasena: 'contrasena con espacios'});

        //Act (actuar)
        const error = await usuario.validate().catch((e)=>e);

        //Assert (verificar)
        expect(error.errors.contrasena.message).toBe('contrasena invalida');
    });

//Prueba 6 trim
    test('modeloUsuarios debe quitar los espacios al inicio y al final de nombre y correo', async()=>{
        //Arrange (preparar)
        const usuario = new modeloUsuarios({...usuarioValido, nombre: '  Natalia  ', correo: '  natalia@correo.com  '});

        //Act (actuar)
        const error = await usuario.validate().catch((e)=>e);

        //Assert (verificar)
        expect(error).toBeUndefined();
        expect(usuario.nombre).toBe('Natalia');
        expect(usuario.correo).toBe('natalia@correo.com');
    });


});