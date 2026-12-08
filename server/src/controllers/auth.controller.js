import { isObjectIdOrHexString } from 'mongoose';
import User from '../models/user.model.js';
import { verifyPassword } from '../utils/password.js';
import { getJwtExpiresIn, signAuthToken } from '../utils/token.js';

const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 128;

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const hasValidCredentialsBody = (email, password) =>
  typeof email === 'string' &&
  typeof password === 'string' &&
  email.trim().length > 0 &&
  password.length > 0 &&
  email.length <= MAX_EMAIL_LENGTH &&
  password.length <= MAX_PASSWORD_LENGTH;

export const login = async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!hasValidCredentialsBody(email, password)) {
    throw createHttpError(400, 'Email y contraseña son obligatorios');
  }

  if (process.env.USE_MOCK_AUTH !== 'true') {
    throw createHttpError(503, 'Autenticación mock desactivada');
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  const passwordMatches = user ? await verifyPassword(password, user.passwordHash) : false;

  if (!user || !user.active || !passwordMatches) {
    throw createHttpError(401, 'Credenciales inválidas');
  }

  return res.status(200).json({
    token: signAuthToken(user),
    expiresIn: getJwtExpiresIn(),
    user: user.toJSON(),
  });
};

export const getMe = async (req, res) => {
  const userId = req.user?.id;

  if (typeof userId !== 'string' || !isObjectIdOrHexString(userId)) {
    throw createHttpError(401, 'Sesión no válida');
  }

  const user = await User.findById(userId);

  if (!user || !user.active) {
    throw createHttpError(401, 'Sesión no válida');
  }

  return res.status(200).json({ user: user.toJSON() });
};
