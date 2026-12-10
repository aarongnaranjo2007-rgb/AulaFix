// Fachada temporal: las páginas consumen esta interfaz y la simulación
// se sustituirá por la API real cuando esté integrada en `develop`.
export {
  IncidentApiError,
  createIncident,
  getIncident,
  getIncidentOptions,
} from './incidents.mock.js';
