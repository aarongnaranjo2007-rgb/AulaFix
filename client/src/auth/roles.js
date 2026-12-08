export const ROLE_LABELS = Object.freeze({
  STUDENT: 'Alumno',
  TEACHER: 'Profesor/a',
  MAINTENANCE: 'Mantenimiento',
  ADMIN: 'Administrador',
});

export const getRoleLabel = (role) => ROLE_LABELS[role] ?? role;
