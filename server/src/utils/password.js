import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);

const HASH_PREFIX = 'scrypt';
const SALT_LENGTH = 16;
const KEY_LENGTH = 64;

export const hashPassword = async (password) => {
  const salt = randomBytes(SALT_LENGTH);
  const derivedKey = await scrypt(password, salt, KEY_LENGTH);

  return `${HASH_PREFIX}$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
};

export const verifyPassword = async (password, storedHash) => {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }

  const [prefix, saltHex, hashHex] = storedHash.split('$');

  if (prefix !== HASH_PREFIX || !saltHex || !hashHex) {
    return false;
  }

  const expectedKey = Buffer.from(hashHex, 'hex');

  if (expectedKey.length !== KEY_LENGTH) {
    return false;
  }

  const derivedKey = await scrypt(password, Buffer.from(saltHex, 'hex'), KEY_LENGTH);

  return timingSafeEqual(derivedKey, expectedKey);
};
