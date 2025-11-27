const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../../src/models/User.model');
const Calculation = require('../../src/models/Calculation.model');
const app = require('../../server'); 

describe('Pruebas de Integración de la API de Calculadora', () => {
    let testUser;
    let testToken;
    let createdCalculationId; // ID auxiliar para pruebas de historial

    // Configuración del entorno de pruebas
    beforeAll(async () => {
        // Desconectar cualquier conexión residual de server.js
        await mongoose.disconnect();

        const dbUri = process.env.MONGO_URI_TEST;
        await mongoose.connect(dbUri);

        // Creación de usuario para pruebas de autenticación
        testUser = await User.create({
            email: 'integration_full@example.com',
            password: 'password123',
            role: 'user'
        });

        // Generación de Token JWT válido
        const secret = process.env.JWT_SECRET;
        testToken = jwt.sign({ userId: testUser._id, role: 'user' }, secret, { expiresIn: '1h' });
    });

    // Limpieza de la base de datos post-ejecución
    afterAll(async () => {
        await User.deleteMany({});
        await Calculation.deleteMany({});
        await mongoose.connection.close();
    });

    // 1. INTERÉS SIMPLE
    describe('POST /api/calculator/simple-interest', () => {
        
        it('debería calcular interés simple y devolver 200 OK', async () => {
            const res = await request(app)
                .post('/api/calculator/simple-interest')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ principal: 1000, rate: 5, time: 1 });

            expect(res.statusCode).toBe(200);
            expect(res.body.outputs.interest).toBe(50);
            expect(res.body.outputs.totalAmount).toBe(1050);
        });

        it('debería validar entradas incorrectas (monto negativo) y devolver 400', async () => {
            const res = await request(app)
                .post('/api/calculator/simple-interest')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ principal: -500, rate: 5, time: 1 });

            expect(res.statusCode).toBe(400);
            expect(res.body.error).toBeDefined();
        });

        it('debería guardar el cálculo cuando save=true y devolver 201 Created', async () => {
            const res = await request(app)
                .post('/api/calculator/simple-interest?save=true')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ principal: 2000, rate: 10, time: 2 });

            expect(res.statusCode).toBe(201);
            expect(res.body._id).toBeDefined();
            expect(res.body.calculationType).toBe('simpleInterest');
            
            // Guardamos este ID para probar luego el módulo de historial
            createdCalculationId = res.body._id;
        });
    });

    // 2. INTERÉS COMPUESTO
    describe('POST /api/calculator/compound-interest', () => {
        
        it('debería calcular interés compuesto correctamente y devolver 200 OK', async () => {
            const res = await request(app)
                .post('/api/calculator/compound-interest')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ principal: 1000, rate: 5, time: 1, compoundsPerYear: 12 });

            expect(res.statusCode).toBe(200);
            expect(res.body.outputs.finalAmount).toBeCloseTo(1051.16, 2);
        });

        it('debería rechazar frecuencia inválida (cero) y devolver 400', async () => {
            const res = await request(app)
                .post('/api/calculator/compound-interest')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ principal: 1000, rate: 5, time: 1, compoundsPerYear: 0 });

            expect(res.statusCode).toBe(400);
            expect(res.body.error).toContain('frecuencia');
        });

        it('debería guardar el cálculo de interés compuesto (save=true) y devolver 201', async () => {
            const res = await request(app)
                .post('/api/calculator/compound-interest?save=true')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ principal: 5000, rate: 4, time: 5, compoundsPerYear: 1 });

            expect(res.statusCode).toBe(201);
            expect(res.body._id).toBeDefined();
            expect(res.body.calculationType).toBe('compoundInterest');
        });
    });

    // 3. PAGO DE PRÉSTAMO (AMORTIZACIÓN)
    describe('POST /api/calculator/loan-payment', () => {
        
        it('debería calcular la cuota mensual y devolver 200 OK', async () => {
            const res = await request(app)
                .post('/api/calculator/loan-payment')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ principal: 10000, rate: 5, time: 24 });

            expect(res.statusCode).toBe(200);
            expect(res.body.outputs.monthlyPayment).toBeGreaterThan(0);
        });

        it('debería rechazar tiempo no entero (meses decimales) y devolver 400', async () => {
            const res = await request(app)
                .post('/api/calculator/loan-payment')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ principal: 10000, rate: 5, time: 12.5 });

            expect(res.statusCode).toBe(400);
            expect(res.body.error).toContain('entero');
        });

        it('debería guardar el cálculo de préstamo (save=true) y devolver 201', async () => {
            const res = await request(app)
                .post('/api/calculator/loan-payment?save=true')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ principal: 150000, rate: 8.5, time: 360 }); // Hipoteca

            expect(res.statusCode).toBe(201);
            expect(res.body._id).toBeDefined();
            expect(res.body.calculationType).toBe('loanPayment');
        });
    });

    // 4. VALOR FUTURO DE ANUALIDAD
    describe('POST /api/calculator/fv-annuity', () => {
        
        it('debería calcular valor futuro y devolver 200 OK', async () => {
            const res = await request(app)
                .post('/api/calculator/fv-annuity')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ payment: 100, rate: 5, time: 1, compoundsPerYear: 12 });

            expect(res.statusCode).toBe(200);
            expect(res.body.outputs.futureValue).toBeGreaterThan(1200);
        });

        it('debería rechazar pago negativo y devolver 400', async () => {
            const res = await request(app)
                .post('/api/calculator/fv-annuity')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ payment: -100, rate: 5, time: 1, compoundsPerYear: 12 });

            expect(res.statusCode).toBe(400);
            expect(res.body.error).toBeDefined();
        });

        it('debería guardar el cálculo de anualidad (save=true) y devolver 201', async () => {
            const res = await request(app)
                .post('/api/calculator/fv-annuity?save=true')
                .set('Authorization', `Bearer ${testToken}`)
                .send({ payment: 500, rate: 6, time: 10, compoundsPerYear: 12 });

            expect(res.statusCode).toBe(201);
            expect(res.body._id).toBeDefined();
            expect(res.body.calculationType).toBe('futureValueAnnuity');
        });
    });

    // Módulo de Historial 
    describe('Endpoints de Gestión de Historial', () => {
        
        it('debería obtener el historial completo incluyendo los guardados (GET /history)', async () => {
            const res = await request(app)
                .get('/api/calculator/history')
                .set('Authorization', `Bearer ${testToken}`);

            expect(res.statusCode).toBe(200);
            expect(Array.isArray(res.body)).toBe(true);
            // Hemos guardado 4 cálculos (1 por cada bloque anterior), debería haber al menos 4
            expect(res.body.length).toBeGreaterThanOrEqual(4);
        });

        it('debería obtener un cálculo específico por ID (GET /history/:id)', async () => {
            const res = await request(app)
                .get(`/api/calculator/history/${createdCalculationId}`)
                .set('Authorization', `Bearer ${testToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body._id).toBe(createdCalculationId);
        });

        it('debería devolver 404 para un ID inexistente', async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const res = await request(app)
                .get(`/api/calculator/history/${fakeId}`)
                .set('Authorization', `Bearer ${testToken}`);

            expect(res.statusCode).toBe(404);
        });

        it('debería eliminar un cálculo por ID (DELETE /history/:id)', async () => {
            const res = await request(app)
                .delete(`/api/calculator/history/${createdCalculationId}`)
                .set('Authorization', `Bearer ${testToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.message).toContain('eliminado');

            // Confirmar que ya no existe
            const check = await request(app)
                .get(`/api/calculator/history/${createdCalculationId}`)
                .set('Authorization', `Bearer ${testToken}`);
            expect(check.statusCode).toBe(404);
        });
    });

    // Seguridad
    describe('Seguridad de la API', () => {
        it('debería rechazar peticiones sin token (401 Unauthorized)', async () => {
            const res = await request(app)
                .post('/api/calculator/simple-interest')
                .send({ principal: 1000, rate: 5, time: 1 });

            expect(res.statusCode).toBe(401);
        });
    });
});