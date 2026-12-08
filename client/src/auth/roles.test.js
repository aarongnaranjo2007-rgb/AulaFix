import { describe, expect, it } from 'vitest';
import { getRoleLabel } from './roles.js';

describe('getRoleLabel', () => {
  it.each([
    ['STUDENT', 'Alumno'],
    ['TEACHER', 'Profesor/a'],
    ['MAINTENANCE', 'Mantenimiento'],
    ['ADMIN', 'Administrador'],
  ])('traduce %s a %s', (role, label) => {
    expect(getRoleLabel(role)).toBe(label);
  });

  it('devuelve el valor original si el rol no se conoce', () => {
    expect(getRoleLabel('UNKNOWN')).toBe('UNKNOWN');
  });
});
