const request = require('supertest');
const mongoose = require('mongoose');
const User = require('../../src/models/User.model');
const app = require('../../server'); 

describe('Pruebas de Integración de Autenticación', () => {
    
    // Datos de prueba
    const testUser = {
        email: 'auth_test@example.com',
        password: 'securePassword123',
        role: 'user'
    };

    // Configuración del entorno de pruebas
    beforeAll(async () => {
        // Desconectar cualquier conexión residual (crítico para evitar errores de jest)
        await mongoose.disconnect();

        // Conectar a la base de datos de test
        const dbUri = process.env.MONGO_URI_TEST;
        await mongoose.connect(dbUri);

        // Limpieza preventiva por si hubo una ejecución fallida anterior
        await User.deleteMany({});
    });

    // Limpieza y cierre post-ejecución
    afterAll(async () => {
        await User.deleteMany({});
        await mongoose.connection.close();
    });

    // 1. REGISTRO DE USUARIO
    describe('POST /api/auth/register', () => {
        
        it('debería registrar un nuevo usuario y devolver 201 Created', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send(testUser);

            expect(res.statusCode).toBe(201);
            expect(res.body.message).toContain('exitosamente');
            expect(res.body.userId).toBeDefined();
        });

        it('debería impedir registrar un email duplicado y devolver 400', async () => {
            // Intentamos registrar al mismo usuario de nuevo
            const res = await request(app)
                .post('/api/auth/register')
                .send(testUser);

            expect(res.statusCode).toBe(400);
            expect(res.body.error).toContain('email');
        });

        it('debería fallar si faltan campos obligatorios', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send({ email: 'incomplete@example.com' }); // Falta password

            // Mongoose o el validador del controlador deberían capturar esto
            expect(res.statusCode).toBe(400); 
        });
    });

    // 2. INICIO DE SESIÓN (LOGIN)
    describe('POST /api/auth/login', () => {
        
        beforeEach(async () => {
            // Limpiamos por si acaso ya existía (para evitar error de duplicado)
            await User.deleteMany({ email: testUser.email });
            
            // Creamos el usuario manualmente usando el Modelo
            await User.create({...testUser});
        });    

        it('debería iniciar sesión con credenciales correctas y devolver token', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email: testUser.email,
                    password: testUser.password
                });

            expect(res.statusCode).toBe(200);
            expect(res.body.token).toBeDefined();
            expect(res.body.user).toBeDefined();
            expect(res.body.user.email).toBe(testUser.email);
        });

        it('debería rechazar contraseña incorrecta con 401 Unauthorized', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email: testUser.email,
                    password: 'wrongPassword'
                });

            expect(res.statusCode).toBe(401);
            expect(res.body.error).toContain('inválidas');
        });

        it('debería rechazar usuario no registrado con 401 Unauthorized', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'ghost@example.com',
                    password: 'password123'
                });

            expect(res.statusCode).toBe(401);
            expect(res.body.error).toContain('inválidas');
        });
    });
});