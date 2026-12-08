import jwt from 'jsonwebtoken';
import { USER_ROLES } from '../models/user.model.js';

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const bearerTokenPattern = /^Bearer\s+(.+)$/i;

export const requireAuth = (req, _res, next) => {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    return next(createHttpError(500, 'JWT_SECRET no está configurado'));
  }

  const authorization = req.headers.authorization;
  const match = typeof authorization === 'string' ? authorization.match(bearerTokenPattern) : null;
  const token = match ? match[1].trim() : '';

  if (!token) {
    return next(createHttpError(401, 'Token de autenticación requerido'));
  }

  let payload;

  try {
    payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return next(createHttpError(401, 'Token inválido o caducado'));
  }

  const isValidPayload =
    typeof payload === 'object' &&
    payload !== null &&
    typeof payload.sub === 'string' &&
    payload.sub.length > 0 &&
    USER_ROLES.includes(payload.role);

  if (!isValidPayload) {
    return next(createHttpError(401, 'Token inválido o caducado'));
  }

  req.user = { id: payload.sub, role: payload.role };
  return next();
};

export const requireRole = (...roles) => {
  const unknownRole = roles.find((role) => !USER_ROLES.includes(role));

  if (unknownRole) {
    throw new Error(`Rol desconocido: ${unknownRole}`);
  }

  return (req, _res, next) => {
    if (!req.user) {
      return next(createHttpError(401, 'Autenticación requerida'));
    }

    if (!roles.includes(req.user.role)) {
      return next(createHttpError(403, 'Permisos insuficientes'));
    }

    return next();
  };
};
