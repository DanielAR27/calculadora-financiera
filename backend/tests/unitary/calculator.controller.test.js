const calculatorController = require('../../src/controllers/calculator.controller');
const calculatorService = require('../../src/services/calculator.service');
const Calculation = require('../../src/models/Calculation.model');

// Mock dependencies
jest.mock('../../src/services/calculator.service');
jest.mock('../../src/models/Calculation.model');

describe('Pruebas Unitarias del Controlador de Calculadora', () => {
    let req, res;

    beforeEach(() => {
        req = {
            body: {},
            query: {},
            user: { userId: 'test-user-id' },
            params: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        jest.clearAllMocks();
    });

    describe('simpleInterest', () => {
        it('debería retornar 400 si el monto principal es inválido', async () => {
            req.body = { principal: -100, time: 1, rate: 0.05 };
            await calculatorController.simpleInterest(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'El monto principal (P) debe ser un número mayor a 0.' });
        });

        it('debería retornar 400 si el tiempo es inválido', async () => {
            req.body = { principal: 1000, time: 0, rate: 0.05 };
            await calculatorController.simpleInterest(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'El tiempo (t) debe ser un número mayor a 0.' });
        });

        it('debería retornar 400 si la tasa de interés es inválida', async () => {
            req.body = { principal: 1000, time: 1, rate: 'invalid' };
            await calculatorController.simpleInterest(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'La tasa de interés (r) debe ser un número válido.' });
        });

        it('debería calcular interés simple y retornar resultado (sin guardar)', async () => {
            req.body = { principal: 1000, time: 1, rate: 5 };
            const mockResult = { 
                principal: 1000, 
                rate: 5, 
                time: 1, 
                interest: 50, 
                totalAmount: 1050 
            };
            calculatorService.calculateSimpleInterest.mockReturnValue(mockResult);

            await calculatorController.simpleInterest(req, res);

            expect(calculatorService.calculateSimpleInterest).toHaveBeenCalledWith(req.body);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ inputs: req.body, outputs: mockResult });
        });

        it('debería calcular y guardar interés simple (save=true)', async () => {
            req.body = { principal: 1000, time: 1, rate: 5 };
            req.query.save = 'true';
            const mockResult = { 
                principal: 1000, 
                rate: 5, 
                time: 1, 
                interest: 50, 
                totalAmount: 1050 
            };
            calculatorService.calculateSimpleInterest.mockReturnValue(mockResult);

            const mockCalculation = {
                user: 'test-user-id',
                calculationType: 'simpleInterest',
                inputs: req.body,
                outputs: mockResult,
                save: jest.fn().mockResolvedValue(true)
            };
            
            Calculation.mockImplementation(() => mockCalculation);

            await calculatorController.simpleInterest(req, res);

            expect(Calculation).toHaveBeenCalledWith({
                user: 'test-user-id',
                calculationType: 'simpleInterest',
                inputs: req.body,
                outputs: mockResult
            });
            expect(mockCalculation.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(mockCalculation);
        });

        it('debería manejar errores del servicio', async () => {
            req.body = { principal: 1000, time: 1, rate: 5 };
            calculatorService.calculateSimpleInterest.mockImplementation(() => {
                throw new Error('Error en el servicio');
            });

            await calculatorController.simpleInterest(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'Error en el servicio' });
        });
    });

    describe('compoundInterest', () => {
        it('debería retornar 400 si el monto principal es inválido', async () => {
            req.body = { principal: -100, time: 1, rate: 5, compoundsPerYear: 12 };
            await calculatorController.compoundInterest(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'El monto principal (P) debe ser un número mayor a 0.' });
        });

        it('debería retornar 400 si el tiempo es inválido', async () => {
            req.body = { principal: 1000, time: 0, rate: 5, compoundsPerYear: 12 };
            await calculatorController.compoundInterest(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'El tiempo (t) debe ser un número mayor a 0.' });
        });

        it('debería retornar 400 si la tasa de interés es inválida', async () => {
            req.body = { principal: 1000, time: 1, rate: 'bad', compoundsPerYear: 12 };
            await calculatorController.compoundInterest(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'La tasa de interés (r) debe ser un número válido.' });
        });

        it('debería retornar 400 si la frecuencia (compoundsPerYear) es inválida', async () => {
            req.body = { principal: 1000, time: 1, rate: 5, compoundsPerYear: 0 };
            await calculatorController.compoundInterest(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'La frecuencia (n) debe ser un entero mayor a 0.' });
        });

        it('debería retornar 400 si la frecuencia no es un entero', async () => {
            req.body = { principal: 1000, time: 1, rate: 5, compoundsPerYear: 1.5 };
            await calculatorController.compoundInterest(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'La frecuencia (n) debe ser un entero mayor a 0.' });
        });

        it('debería calcular interés compuesto (sin guardar)', async () => {
            req.body = { principal: 1000, time: 1, rate: 5, compoundsPerYear: 12 };
            const mockResult = { 
                principal: 1000,
                rate: 5,
                time: 1,
                compoundsPerYear: 12,
                totalInterest: 51.16,
                finalAmount: 1051.16
            };
            calculatorService.calculateCompoundInterest.mockReturnValue(mockResult);

            await calculatorController.compoundInterest(req, res);

            expect(calculatorService.calculateCompoundInterest).toHaveBeenCalledWith(req.body);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ inputs: req.body, outputs: mockResult });
        });

        it('debería calcular y guardar interés compuesto (save=true)', async () => {
            req.body = { principal: 1000, time: 1, rate: 5, compoundsPerYear: 12 };
            req.query.save = 'true';
            const mockResult = { 
                principal: 1000,
                rate: 5,
                time: 1,
                compoundsPerYear: 12,
                totalInterest: 51.16,
                finalAmount: 1051.16
            };
            calculatorService.calculateCompoundInterest.mockReturnValue(mockResult);

            const mockCalculation = {
                user: 'test-user-id',
                calculationType: 'compoundInterest',
                inputs: req.body,
                outputs: mockResult,
                save: jest.fn().mockResolvedValue(true)
            };
            
            Calculation.mockImplementation(() => mockCalculation);

            await calculatorController.compoundInterest(req, res);

            expect(mockCalculation.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
        });

        it('debería manejar errores del servicio', async () => {
            req.body = { principal: 1000, time: 1, rate: 5, compoundsPerYear: 12 };
            calculatorService.calculateCompoundInterest.mockImplementation(() => {
                throw new Error('Error en compoundInterest');
            });

            await calculatorController.compoundInterest(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'Error en compoundInterest' });
        });
    });

    describe('loanPayment', () => {
        it('debería retornar 400 si el monto principal es inválido', async () => {
            req.body = { principal: -1000, rate: 5, time: 12 };
            await calculatorController.loanPayment(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'El monto principal (P) debe ser un número mayor a 0.' });
        });

        it('debería retornar 400 si el tiempo no es un entero', async () => {
            req.body = { principal: 1000, rate: 5, time: 1.5 };
            await calculatorController.loanPayment(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'El número de pagos (t) debe ser un entero mayor a 0.' });
        });

        it('debería retornar 400 si la tasa de interés es inválida', async () => {
            req.body = { principal: 1000, rate: 'invalid', time: 12 };
            await calculatorController.loanPayment(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'La tasa de interés (r) debe ser un número válido.' });
        });

        it('debería calcular pago de préstamo (sin guardar)', async () => {
            req.body = { principal: 1000, rate: 5, time: 12 };
            const mockResult = { 
                monthlyPayment: 85.60,
                totalPayment: 1027.20,
                totalInterest: 27.20
            };
            calculatorService.calculateLoanPayment.mockReturnValue(mockResult);

            await calculatorController.loanPayment(req, res);

            expect(calculatorService.calculateLoanPayment).toHaveBeenCalledWith(req.body);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ inputs: req.body, outputs: mockResult });
        });

        it('debería calcular y guardar pago de préstamo (save=true)', async () => {
            req.body = { principal: 1000, rate: 5, time: 12 };
            req.query.save = 'true';
            const mockResult = { 
                monthlyPayment: 85.60,
                totalPayment: 1027.20,
                totalInterest: 27.20
            };
            calculatorService.calculateLoanPayment.mockReturnValue(mockResult);

            const mockCalculation = {
                user: 'test-user-id',
                calculationType: 'loanPayment',
                inputs: req.body,
                outputs: mockResult,
                save: jest.fn().mockResolvedValue(true)
            };
            
            Calculation.mockImplementation(() => mockCalculation);

            await calculatorController.loanPayment(req, res);

            expect(mockCalculation.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
        });

        it('debería manejar errores del servicio', async () => {
            req.body = { principal: 1000, rate: 5, time: 12 };
            calculatorService.calculateLoanPayment.mockImplementation(() => {
                throw new Error('Error en loanPayment');
            });

            await calculatorController.loanPayment(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'Error en loanPayment' });
        });
    });

    describe('futureValueAnnuity', () => {
        it('debería retornar 400 si el pago es inválido', async () => {
            req.body = { payment: -100, rate: 5, time: 1, compoundsPerYear: 12 };
            await calculatorController.futureValueAnnuity(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'El pago periódico (Pmt) debe ser mayor a 0.' });
        });

        it('debería retornar 400 si la tasa de interés es inválida', async () => {
            req.body = { payment: 100, rate: 'invalid', time: 1, compoundsPerYear: 12 };
            await calculatorController.futureValueAnnuity(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'La tasa de interés (r) debe ser válida.' });
        });

        it('debería retornar 400 si el tiempo es inválido', async () => {
            req.body = { payment: 100, rate: 5, time: -1, compoundsPerYear: 12 };
            await calculatorController.futureValueAnnuity(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'El tiempo (t) debe ser mayor a 0.' });
        });

        it('debería retornar 400 si la frecuencia no es un entero', async () => {
            req.body = { payment: 100, rate: 5, time: 1, compoundsPerYear: 1.5 };
            await calculatorController.futureValueAnnuity(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'La frecuencia (n) debe ser un entero mayor a 0.' });
        });

        it('debería calcular valor futuro de anualidad (sin guardar)', async () => {
            req.body = { payment: 100, rate: 5, time: 1, compoundsPerYear: 12 };
            const mockResult = { 
                futureValue: 1230.42,
                totalPrincipal: 1200,
                totalInterest: 30.42
            };
            calculatorService.calculateFutureValueAnnuity.mockReturnValue(mockResult);

            await calculatorController.futureValueAnnuity(req, res);

            expect(calculatorService.calculateFutureValueAnnuity).toHaveBeenCalledWith(req.body);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ inputs: req.body, outputs: mockResult });
        });

        it('debería calcular y guardar valor futuro de anualidad (save=true)', async () => {
            req.body = { payment: 100, rate: 5, time: 1, compoundsPerYear: 12 };
            req.query.save = 'true';
            const mockResult = { 
                futureValue: 1230.42,
                totalPrincipal: 1200,
                totalInterest: 30.42
            };
            calculatorService.calculateFutureValueAnnuity.mockReturnValue(mockResult);

            const mockCalculation = {
                user: 'test-user-id',
                calculationType: 'futureValueAnnuity',
                inputs: req.body,
                outputs: mockResult,
                save: jest.fn().mockResolvedValue(true)
            };
            
            Calculation.mockImplementation(() => mockCalculation);

            await calculatorController.futureValueAnnuity(req, res);

            expect(mockCalculation.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
        });

        it('debería manejar errores del servicio', async () => {
            req.body = { payment: 100, rate: 5, time: 1, compoundsPerYear: 12 };
            calculatorService.calculateFutureValueAnnuity.mockImplementation(() => {
                throw new Error('Error en futureValueAnnuity');
            });

            await calculatorController.futureValueAnnuity(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'Error en futureValueAnnuity' });
        });
    });

    describe('getHistory', () => {
        it('debería retornar el historial del usuario', async () => {
            const mockCalculations = [{ id: 1 }, { id: 2 }];
            const mockChain = {
                sort: jest.fn().mockReturnThis(),
                limit: jest.fn().mockResolvedValue(mockCalculations)
            };
            Calculation.find.mockReturnValue(mockChain);

            await calculatorController.getHistory(req, res);

            expect(Calculation.find).toHaveBeenCalledWith({ user: 'test-user-id' });
            expect(mockChain.sort).toHaveBeenCalledWith({ createdAt: -1 });
            expect(mockChain.limit).toHaveBeenCalledWith(20);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockCalculations);
        });

        it('debería manejar errores al obtener el historial', async () => {
            Calculation.find.mockImplementation(() => {
                throw new Error('Database Error');
            });

            await calculatorController.getHistory(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({ error: 'Error al obtener el historial.' });
        });
    });

    describe('getCalculationById', () => {
        it('debería retornar el cálculo si existe y pertenece al usuario', async () => {
            req.params.id = 'calc-id';
            const mockCalculation = { _id: 'calc-id', user: 'test-user-id' };
            Calculation.findOne.mockResolvedValue(mockCalculation);

            await calculatorController.getCalculationById(req, res);

            expect(Calculation.findOne).toHaveBeenCalledWith({ _id: 'calc-id', user: 'test-user-id' });
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockCalculation);
        });

        it('debería retornar 404 si el cálculo no se encuentra', async () => {
            req.params.id = 'calc-id';
            Calculation.findOne.mockResolvedValue(null);

            await calculatorController.getCalculationById(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ error: 'Cálculo no encontrado.' });
        });

        it('debería manejar errores generales', async () => {
            req.params.id = 'calc-id';
            Calculation.findOne.mockRejectedValue(new Error('DB Error'));

            await calculatorController.getCalculationById(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({ error: 'Error al obtener el cálculo.' });
        });
    });

    describe('deleteCalculation', () => {
        it('debería eliminar el cálculo si se encuentra', async () => {
            req.params.id = 'calc-id';
            const mockCalculation = { _id: 'calc-id' };
            Calculation.findOneAndDelete.mockResolvedValue(mockCalculation);

            await calculatorController.deleteCalculation(req, res);

            expect(Calculation.findOneAndDelete).toHaveBeenCalledWith({ _id: 'calc-id', user: 'test-user-id' });
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ message: 'Cálculo eliminado', id: 'calc-id' });
        });

        it('debería retornar 404 si el cálculo a eliminar no existe', async () => {
            req.params.id = 'calc-id';
            Calculation.findOneAndDelete.mockResolvedValue(null);

            await calculatorController.deleteCalculation(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ error: 'Cálculo no encontrado.' });
        });

        it('debería manejar errores durante la eliminación', async () => {
            req.params.id = 'calc-id';
            Calculation.findOneAndDelete.mockRejectedValue(new Error('DB Error'));

            await calculatorController.deleteCalculation(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({ error: 'Error al eliminar el cálculo.' });
        });
    });
});