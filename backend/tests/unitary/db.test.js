const connectDB = require('../../src/config/db');
const mongoose = require('mongoose');

// Mock de mongoose
jest.mock('mongoose');

describe('Pruebas de Conexión a DB (db.js)', () => {
    let mockExit;
    let mockConsoleError;

    beforeAll(() => {
        // Espiamos y anulamos process.exit y console.error para no ensuciar el test runner
        mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {});
        mockConsoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterAll(() => {
        mockExit.mockRestore();
        mockConsoleError.mockRestore();
    });

    it('debería conectar exitosamente', async () => {
        mongoose.connect.mockResolvedValueOnce(); // Simula éxito
        await connectDB();
        expect(mongoose.connect).toHaveBeenCalled();
        expect(mockExit).not.toHaveBeenCalled();
    });

    it('debería manejar error de conexión y cerrar el proceso', async () => {
        const errorMsg = 'Error fatal de conexión';
        mongoose.connect.mockRejectedValueOnce(new Error(errorMsg)); // Simula fallo

        await connectDB();

        expect(mongoose.connect).toHaveBeenCalled();
        expect(mockConsoleError).toHaveBeenCalledWith(expect.stringContaining('Error al conectar'), errorMsg);
        expect(mockExit).toHaveBeenCalledWith(1); 
    });
});