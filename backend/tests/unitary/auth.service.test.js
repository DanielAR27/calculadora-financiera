const authService = require('../../src/services/auth.service');
const User = require('../../src/models/User.model');
const jwt = require('jsonwebtoken');

// Mock dependencies
jest.mock('../../src/models/User.model');
jest.mock('jsonwebtoken');

describe('Pruebas Unitarias del Auth Service', () => {
    
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('register', () => {
        it('debería registrar un usuario nuevo correctamente', async () => {
            const userData = { email: 'test@test.com', password: '123' };
            
            // Mock: No existe usuario previo
            User.findOne.mockResolvedValue(null);
            
            // Mock: Constructor del modelo y método save
            const mockSave = jest.fn();
            User.mockImplementation((data) => ({
                ...data,
                save: mockSave
            }));

            const result = await authService.register(userData);

            expect(User.findOne).toHaveBeenCalledWith({ email: userData.email });
            expect(mockSave).toHaveBeenCalled();
            expect(result.email).toBe(userData.email);
        });

        it('debería lanzar error si el email ya existe', async () => {
            const userData = { email: 'existente@test.com', password: '123' };
            
            // Mock: Existe usuario
            User.findOne.mockResolvedValue({ email: 'existente@test.com' });

            await expect(authService.register(userData))
                .rejects
                .toThrow('El email ya está en uso');
            
            // Aseguramos que NO intente guardar nada
            expect(User).not.toHaveBeenCalled(); 
        });
    });

    describe('login', () => {
        it('debería retornar token y usuario si las credenciales son válidas', async () => {
            const credentials = { email: 'test@test.com', password: '123' };
            const mockUser = {
                _id: 'user-id',
                email: 'test@test.com',
                role: 'user',
                comparePassword: jest.fn().mockResolvedValue(true)
            };

            User.findOne.mockResolvedValue(mockUser);
            jwt.sign.mockReturnValue('fake-token');

            const result = await authService.login(credentials);

            expect(User.findOne).toHaveBeenCalledWith({ email: credentials.email });
            expect(mockUser.comparePassword).toHaveBeenCalledWith(credentials.password);
            expect(jwt.sign).toHaveBeenCalled();
            expect(result).toHaveProperty('token', 'fake-token');
            expect(result.user).toHaveProperty('id', 'user-id');
        });

        it('debería lanzar error si el usuario no existe', async () => {
            const credentials = { email: 'noexiste@test.com', password: '123' };
            User.findOne.mockResolvedValue(null);

            await expect(authService.login(credentials))
                .rejects
                .toThrow('Credenciales inválidas');
        });

        it('debería lanzar error si la contraseña es incorrecta', async () => {
            const credentials = { email: 'test@test.com', password: 'wrong' };
            const mockUser = {
                comparePassword: jest.fn().mockResolvedValue(false)
            };

            User.findOne.mockResolvedValue(mockUser);

            await expect(authService.login(credentials))
                .rejects
                .toThrow('Credenciales inválidas');
        });
    });
});