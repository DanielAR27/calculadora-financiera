const calculatorService = require('../../src/services/calculator.service');

describe('Calculator Service Tests', () => {

    describe('calculateSimpleInterest', () => {
        it('debería calcular el intest simple correctamente', () => {
            const data = { principal: 1000, rate: 5, time: 1 };
            const result = calculatorService.calculateSimpleInterest(data);
            
            expect(result.interest).toBe(50);
            expect(result.totalAmount).toBe(1050);
        });

        it('debería lanzar error para entradas inválidas', () => {
            const data = { principal: -1000, rate: 5, time: 1 };
            expect(() => calculatorService.calculateSimpleInterest(data))
                .toThrow("El valor de 'principal' debe ser un número positivo.");
        });
    });

    describe('calculateCompoundInterest', () => {
        it('debería calcular el interes compuesto correctamente', () => {
            const data = { principal: 1000, rate: 5, time: 1, compoundsPerYear: 12 };
            const result = calculatorService.calculateCompoundInterest(data);
            
            expect(result.finalAmount).toBeCloseTo(1051.16, 2);
            expect(result.totalInterest).toBeCloseTo(51.16, 2);
        });

        it('debería lanzar error si compoundsPerYear es cero', () => {
            const data = { principal: 1000, rate: 5, time: 1, compoundsPerYear: 0 };
            expect(() => calculatorService.calculateCompoundInterest(data))
                .toThrow("'compoundsPerYear' no puede ser cero.");
        });
    });

    describe('calculateLoanPayment', () => {
        it('debería calcular pago de préstamo correctamente', () => {
            // Caso estándar: P=10000, r=5%, t=24 meses
            const data = { principal: 10000, rate: 5, time: 24 };
            const result = calculatorService.calculateLoanPayment(data);

            expect(result.monthlyPayment).toBeCloseTo(438.71, 2);
            // El cálculo flotante directo da ~10529.13, no .04
            expect(result.totalPayment).toBeCloseTo(10529.13, 2);
            expect(result.totalInterest).toBeCloseTo(529.13, 2);
        });

        it('debería calcularse para un préstamo a corto plazo', () => {
            // Caso corto: P=5000, r=6%, t=12 meses
            const data = { principal: 5000, rate: 6, time: 12 };
            const result = calculatorService.calculateLoanPayment(data);

            expect(result.monthlyPayment).toBeCloseTo(430.33, 2);
            // Corregido: El cálculo directo da ~163.99
            expect(result.totalInterest).toBeCloseTo(163.99, 2);
        });

        it('debería calcularse para un préstamo a largo plazo', () => {
            // Caso largo: Hipoteca P=200000, r=3.5%, t=360 meses (30 años)
            const data = { principal: 200000, rate: 3.5, time: 360 };
            const result = calculatorService.calculateLoanPayment(data);

            expect(result.monthlyPayment).toBeCloseTo(898.09, 2);
            // El cálculo flotante directo da ~323312.18
            expect(result.totalPayment).toBeCloseTo(323312.18, 2);
        });
    });

    describe('calculateFutureValueAnnuity', () => {
        it('debería calcular correctamente el valor futuro de la anualidad', () => {
            // Caso: Pmt=100, r=5%, t=2 años, n=12 (mensual)
            const data = { payment: 100, rate: 5, time: 2, compoundsPerYear: 12 };
            const result = calculatorService.calculateFutureValueAnnuity(data);

            // El resultado matemático exacto es 2518.59
            expect(result.futureValue).toBeCloseTo(2518.59, 2);
            expect(result.totalPrincipal).toBe(2400);
            expect(result.totalInterest).toBeCloseTo(118.59, 2);
        });

        it('debería manejar la capitalización compuesta de alta frecuencia', () => {
            // Caso alta frecuencia: Pmt=50, r=4%, t=1 año, n=365 (diario)
            const data = { payment: 50, rate: 4, time: 1, compoundsPerYear: 365 };
            const result = calculatorService.calculateFutureValueAnnuity(data);

            // El resultado matemático exacto es 18618.87
            expect(result.futureValue).toBeCloseTo(18618.87, 2);
            expect(result.totalPrincipal).toBe(18250);
        });
    });
});