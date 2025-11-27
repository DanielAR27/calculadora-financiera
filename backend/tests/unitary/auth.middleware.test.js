const { verifyToken } = require('../../src/middleware/auth.middleware');
const jwt = require('jsonwebtoken');

// Mock dependencies
jest.mock('jsonwebtoken');

describe('Pruebas Unitarias del Auth Middleware', () => {
    let req, res, next;

    beforeEach(() => {
        req = {
            headers: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        next = jest.fn();
        jest.clearAllMocks();
    });

    it('debería rechazar acceso si no hay token (401)', () => {
        // No headers
        verifyToken(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ error: 'Acceso denegado. No se proporcionó token.' });
        expect(next).not.toHaveBeenCalled();
    });

    it('debería rechazar acceso si el token es inválido o expirado (401)', () => {
        req.headers['authorization'] = 'Bearer invalid-token';
        
        // Mock: jwt.verify lanza error
        jwt.verify.mockImplementation(() => {
            throw new Error('Invalid token');
        });

        verifyToken(req, res, next);

        expect(jwt.verify).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ error: 'Token inválido.' });
        expect(next).not.toHaveBeenCalled();
    });

    it('debería permitir acceso y adjuntar usuario si el token es válido', () => {
        req.headers['authorization'] = 'Bearer valid-token';
        const mockPayload = { userId: '123', role: 'admin' };
        
        // Mock: jwt.verify retorna payload
        jwt.verify.mockReturnValue(mockPayload);

        verifyToken(req, res, next);

        expect(jwt.verify).toHaveBeenCalled();
        expect(req.user).toEqual(mockPayload); // Verifica que adjuntó el usuario a req
        expect(next).toHaveBeenCalled(); // Verifica que pasó al siguiente
        expect(res.status).not.toHaveBeenCalled(); // No debe responder error
    });
});