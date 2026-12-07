import { describe, expect, it } from 'vitest';
import User, { DEFAULT_USER_ROLE, USER_ROLES } from '../src/models/user.model.js';

const validUser = {
  name: 'Ana García',
  email: 'Ana.Garcia@Example.com',
  passwordHash: 'hashed-password',
};

describe('User model', () => {
  it('crea un usuario válido con los valores por defecto', () => {
    const user = new User(validUser);

    expect(user.validateSync()).toBeUndefined();
    expect(user.role).toBe(DEFAULT_USER_ROLE);
    expect(user.role).toBe('STUDENT');
    expect(user.active).toBe(true);
  });

  it('guarda el email en minúsculas', () => {
    const user = new User(validUser);

    expect(user.email).toBe('ana.garcia@example.com');
  });

  it('falla la validación cuando falta el email', () => {
    const user = new User({
      name: 'Ana García',
      passwordHash: 'hashed-password',
    });

    const error = user.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.email).toBeDefined();
  });

  it('falla la validación cuando el role no está permitido', () => {
    const user = new User({
      ...validUser,
      role: 'ALUMNO',
    });

    const error = user.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.role).toBeDefined();
  });

  it('no incluye passwordHash en toJSON()', () => {
    const user = new User(validUser);

    const json = user.toJSON();

    expect(json).not.toHaveProperty('passwordHash');
    expect(json.name).toBe(validUser.name);
    expect(json.email).toBe('ana.garcia@example.com');
  });

  it('excluye passwordHash de las consultas por defecto', () => {
    expect(User.schema.path('passwordHash').options.select).toBe(false);
  });

  it('declara los roles en inglés y las marcas de fecha', () => {
    expect(USER_ROLES).toEqual(['STUDENT', 'TEACHER', 'MAINTENANCE', 'ADMIN']);
    expect(User.schema.path('role').enumValues).toEqual(USER_ROLES);
    expect(User.schema.path('createdAt')).toBeDefined();
    expect(User.schema.path('updatedAt')).toBeDefined();
  });
});
