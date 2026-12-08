import jwt from 'jsonwebtoken';

export const getJwtExpiresIn = () => process.env.JWT_EXPIRES_IN || '8h';

export const signAuthToken = (user) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    const error = new Error('JWT_SECRET no está configurado');
    error.status = 500;
    throw error;
  }

  return jwt.sign({ role: user.role }, secret, {
    algorithm: 'HS256',
    subject: user._id.toString(),
    expiresIn: getJwtExpiresIn(),
  });
};
