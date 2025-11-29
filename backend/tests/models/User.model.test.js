require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../../src/models/User.model');

describe('Pruebas del Modelo User', () => {
    
    beforeAll(async () => {
        await mongoose.disconnect();
        await mongoose.connect(process.env.MONGO_URI_TEST);
    });

    afterEach(async () => {
        await User.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.connection.close();
    });

    describe('Validaciones', () => {
        it('debería crear un usuario válido con rol por defecto "user"', async () => {
            const userData = { email: 'test@example.com', password: 'password123' };
            const user = new User(userData);
            const savedUser = await user.save();

            expect(savedUser._id).toBeDefined();
            expect(savedUser.email).toBe(userData.email);
            expect(savedUser.role).toBe('user');
            expect(savedUser.password).not.toBe(userData.password); // Debe estar hasheada
        });

        it('debería fallar si falta el email o password', async () => {
            const user = new User({}); // Vacío
            
            try {
                await user.save();
            } catch (error) {
                expect(error.errors.email).toBeDefined();
                expect(error.errors.password).toBeDefined();
            }
        });

        it('debería fallar si el email ya existe (duplicado)', async () => {
            const userData = { email: 'unique@example.com', password: '123456' };
            await new User(userData).save();

            const duplicateUser = new User(userData);

            try {
                await duplicateUser.save();
            } catch (error) {
                // Código de error de Mongo para duplicados es 11000
                expect(error.code).toBe(11000); 
            }
        });

        it('debería fallar si la contraseña es muy corta', async () => {
            const user = new User({ email: 'short@test.com', password: '123' });
            
            try {
                await user.save();
            } catch (error) {
                expect(error.errors.password).toBeDefined();
                expect(error.errors.password.message).toContain('6 caracteres');
            }
        });

        it('debería fallar si el rol no es válido', async () => {
            const user = new User({ 
                email: 'role@test.com', 
                password: 'password123',
                role: 'superadmin' // Inválido
            });
            
            try {
                await user.save();
            } catch (error) {
                expect(error.errors.role).toBeDefined();
            }
        });
    });

    describe('Hooks y Métodos', () => {
        it('debería hashear la contraseña correctamente', async () => {
            const user = new User({ email: 'hash@test.com', password: 'plainpassword' });
            await user.save();
            expect(user.password).toMatch(/^\$2[ayb]\$.{56}$/); // Regex de bcrypt
        });

        it('no debería re-hashear la contraseña si no se ha modificado (fix coverage)', async () => {
            // Crear el usuario inicial
            const user = new User({ email: 'nochange@test.com', password: 'password123' });
            await user.save();
            const firstHash = user.password;

            // Buscar el usuario "fresco" de la BD antes de editarlo
            const userToUpdate = await User.findById(user._id);
            
            // Modificar el email en la instancia fresca
            userToUpdate.email = 'changed@test.com';
            await userToUpdate.save(); 

            // Verificar
            const updatedUser = await User.findById(user._id);
            expect(updatedUser.password).toBe(firstHash); // El hash debe ser idéntico
        });

        it('comparePassword debería retornar true para password correcto', async () => {
            const user = new User({ email: 'auth@test.com', password: 'secretpassword' });
            await user.save();

            const isMatch = await user.comparePassword('secretpassword');
            expect(isMatch).toBe(true);
        });

        it('comparePassword debería retornar false para password incorrecto', async () => {
            const user = new User({ email: 'auth2@test.com', password: 'secretpassword' });
            await user.save();

            const isMatch = await user.comparePassword('wrongpassword');
            expect(isMatch).toBe(false);
        });
    });
});