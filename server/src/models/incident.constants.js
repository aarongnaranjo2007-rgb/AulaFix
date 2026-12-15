export const INCIDENT_CATEGORY_OPTIONS = Object.freeze([
  Object.freeze({ value: 'ELECTRICITY', label: 'Electricidad' }),
  Object.freeze({ value: 'PLUMBING', label: 'Fontanería' }),
  Object.freeze({ value: 'FURNITURE', label: 'Mobiliario y cerrajería' }),
  Object.freeze({ value: 'IT_EQUIPMENT', label: 'Equipos TIC' }),
  Object.freeze({ value: 'CLEANING', label: 'Limpieza' }),
  Object.freeze({ value: 'OTHER', label: 'Otros' }),
]);

export const INCIDENT_SPACE_OPTIONS = Object.freeze([
  Object.freeze({ value: 'CLASSROOM', label: 'Aula' }),
  Object.freeze({ value: 'LAB', label: 'Laboratorio / Taller' }),
  Object.freeze({ value: 'LIBRARY', label: 'Biblioteca' }),
  Object.freeze({ value: 'GYM', label: 'Gimnasio / Pista' }),
  Object.freeze({ value: 'CAFETERIA', label: 'Cafetería' }),
  Object.freeze({ value: 'RESTROOMS', label: 'Aseos' }),
  Object.freeze({ value: 'CORRIDOR', label: 'Pasillo' }),
  Object.freeze({ value: 'COURTYARD', label: 'Patio / Exteriores' }),
  Object.freeze({ value: 'OTHER', label: 'Otro espacio' }),
]);

export const INCIDENT_FLOOR_OPTIONS = Object.freeze([
  Object.freeze({ value: 'GROUND', label: 'Planta baja' }),
  Object.freeze({ value: 'FIRST', label: 'Primera planta' }),
  Object.freeze({ value: 'SECOND', label: 'Segunda planta' }),
  Object.freeze({ value: 'THIRD', label: 'Tercera planta' }),
  Object.freeze({ value: 'OUTDOOR', label: 'Exterior' }),
]);

export const INCIDENT_STATUSES = Object.freeze([
  'PENDING',
  'IN_REVIEW',
  'IN_REPAIR',
  'RESOLVED',
  'DISMISSED',
]);

export const DEFAULT_INCIDENT_STATUS = 'PENDING';

export const INCIDENT_CATEGORIES = Object.freeze(
  INCIDENT_CATEGORY_OPTIONS.map((option) => option.value),
);

export const INCIDENT_SPACES = Object.freeze(
  INCIDENT_SPACE_OPTIONS.map((option) => option.value),
);

export const INCIDENT_FLOORS = Object.freeze(
  INCIDENT_FLOOR_OPTIONS.map((option) => option.value),
);
