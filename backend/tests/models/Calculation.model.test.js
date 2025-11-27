require('dotenv').config();
const mongoose = require('mongoose');
const Calculation = require('../../src/models/Calculation.model');

describe('Pruebas del Modelo Calculation', () => {
    
    beforeAll(async () => {
        await mongoose.disconnect();
        await mongoose.connect(process.env.MONGO_URI_TEST);
    });

    afterEach(async () => {
        await Calculation.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.connection.close();
    });

    it('debería guardar un cálculo válido correctamente', async () => {
        const validCalc = {
            user: new mongoose.Types.ObjectId(), // ID ficticio válido
            calculationType: 'simpleInterest',
            inputs: { principal: 1000 },
            outputs: { result: 1050 }
        };

        const calc = new Calculation(validCalc);
        const savedCalc = await calc.save();

        expect(savedCalc._id).toBeDefined();
        expect(savedCalc.calculationType).toBe('simpleInterest');
    });

    it('debería fallar si faltan campos requeridos', async () => {
        const calc = new Calculation({}); // Objeto vacío

        try {
            await calc.save();
        } catch (error) {
            expect(error.errors.user).toBeDefined();
            expect(error.errors.calculationType).toBeDefined();
            expect(error.errors.inputs).toBeDefined();
            expect(error.errors.outputs).toBeDefined();
        }
    });

    it('debería fallar si calculationType no está en el enum', async () => {
        const invalidCalc = {
            user: new mongoose.Types.ObjectId(),
            calculationType: 'superComplexMath', // Tipo no permitido
            inputs: {},
            outputs: {}
        };

        try {
            await new Calculation(invalidCalc).save();
        } catch (error) {
            expect(error.errors.calculationType).toBeDefined();
        }
    });
});