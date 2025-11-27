const authController = require('../../src/controllers/auth.controller');
const authService = require('../../src/services/auth.service');

// Mock dependencies
jest.mock('../../src/services/auth.service');

describe('Pruebas Unitarias del Controlador de Autenticación', () => {
    let req, res;

    beforeEach(() => {
        req = {
            body: {},
            query: {},
            user: {},
            params: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        jest.clearAllMocks();
    });

    describe('register', () => {
        it('debería registrar un usuario exitosamente y retornar 201', async () => {
            req.body = { email: 'test@example.com', password: 'password123' };
            const mockUser = { _id: 'new-user-id', email: 'test@example.com' };
            
            authService.register.mockResolvedValue(mockUser);

            await authController.register(req, res);

            expect(authService.register).toHaveBeenCalledWith(req.body);
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith({
                message: 'Usuario registrado exitosamente',
                userId: 'new-user-id'
            });
        });

        it('debería retornar 400 si el servicio falla (validación o duplicado)', async () => {
            req.body = { email: 'test@example.com', password: 'short' };
            const errorMessage = 'La contraseña es muy corta';
            
            authService.register.mockRejectedValue(new Error(errorMessage));

            await authController.register(req, res);

            expect(authService.register).toHaveBeenCalledWith(req.body);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: errorMessage });
        });
    });

    describe('login', () => {
        it('debería iniciar sesión exitosamente y retornar token', async () => {
            req.body = { email: 'test@example.com', password: 'password123' };
            const mockResponse = {
                token: 'valid.jwt.token',
                user: { _id: 'user-id', email: 'test@example.com' }
            };

            authService.login.mockResolvedValue(mockResponse);

            await authController.login(req, res);

            expect(authService.login).toHaveBeenCalledWith(req.body);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockResponse);
        });

        it('debería retornar 401 si las credenciales son incorrectas', async () => {
            req.body = { email: 'test@example.com', password: 'wrong' };
            const errorMessage = 'Credenciales inválidas';

            authService.login.mockRejectedValue(new Error(errorMessage));

            await authController.login(req, res);

            expect(authService.login).toHaveBeenCalledWith(req.body);
            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith({ error: errorMessage });
        });
    });
});